from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from typing import List, Dict, Any
from uuid import UUID
from datetime import datetime, timedelta

from ....core.database import get_db
from ....models.user import User
from ....models.form import Form, FormSubmission
from ....schemas.form import (
    Form as FormSchema, 
    FormCreate, 
    FormUpdate,
    FormSubmission as FormSubmissionSchema,
    FormSubmissionCreate
)
from ....auth.security import get_current_active_user
from ....services.form_submission import form_submission_service

router = APIRouter()

@router.post("/", response_model=FormSchema)
async def create_form(
    form_data: FormCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a new form"""
    db_form = Form(
        user_id=current_user.id,
        title=form_data.title,
        description=form_data.description,
        schema=form_data.schema,
        salesforce_config=form_data.salesforce_config,
        email_config=form_data.email_config,
        settings=form_data.settings,
        is_published=form_data.is_published
    )
    
    db.add(db_form)
    await db.commit()
    await db.refresh(db_form)
    
    return db_form

@router.get("/", response_model=List[FormSchema])
async def get_user_forms(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all forms for the current user"""
    result = await db.execute(
        select(Form)
        .where(Form.user_id == current_user.id)
        .offset(skip)
        .limit(limit)
        .order_by(Form.created_at.desc())
    )
    forms = result.scalars().all()
    return forms

@router.get("/{form_id}", response_model=FormSchema)
async def get_form(
    form_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get a specific form"""
    result = await db.execute(
        select(Form).where(
            Form.id == form_id,
            Form.user_id == current_user.id
        )
    )
    form = result.scalar_one_or_none()
    
    if not form:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Form not found"
        )
    
    return form

@router.put("/{form_id}", response_model=FormSchema)
async def update_form(
    form_id: UUID,
    form_update: FormUpdate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Update a form"""
    result = await db.execute(
        select(Form).where(
            Form.id == form_id,
            Form.user_id == current_user.id
        )
    )
    form = result.scalar_one_or_none()
    
    if not form:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Form not found"
        )
    
    update_data = form_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(form, field, value)
    
    await db.commit()
    await db.refresh(form)
    return form

@router.delete("/{form_id}")
async def delete_form(
    form_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a form"""
    result = await db.execute(
        select(Form).where(
            Form.id == form_id,
            Form.user_id == current_user.id
        )
    )
    form = result.scalar_one_or_none()
    
    if not form:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Form not found"
        )
    
    await db.delete(form)
    await db.commit()
    return {"message": "Form deleted successfully"}

@router.post("/{form_id}/submit", response_model=FormSubmissionSchema)
async def submit_form(
    form_id: UUID,
    submission_data: FormSubmissionCreate,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    """Submit a form (public endpoint)"""
    # Get form (must be published)
    result = await db.execute(
        select(Form).where(
            Form.id == form_id,
            Form.is_published == True
        )
    )
    form = result.scalar_one_or_none()
    
    if not form:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Form not found or not published"
        )
    
    # Create submission
    db_submission = FormSubmission(
        form_id=form_id,
        data=submission_data.data,
        status="pending",
        ip_address=submission_data.ip_address or request.client.host,
        user_agent=submission_data.user_agent or request.headers.get("user-agent")
    )
    
    db.add(db_submission)
    await db.commit()
    await db.refresh(db_submission)
    
    # Process submission asynchronously (validate, send to Salesforce, send emails)
    # For now, we'll process synchronously but this could be moved to a background task
    try:
        await form_submission_service.process_submission(db_submission, db)
    except Exception as e:
        # Log error but don't fail the submission - it's already saved
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error processing submission {db_submission.id}: {e}")
    
    return db_submission

@router.get("/{form_id}/submissions", response_model=List[FormSubmissionSchema])
async def get_form_submissions(
    form_id: UUID,
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get submissions for a form"""
    # Verify form ownership
    result = await db.execute(
        select(Form).where(
            Form.id == form_id,
            Form.user_id == current_user.id
        )
    )
    form = result.scalar_one_or_none()
    
    if not form:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Form not found"
        )
    
    # Get submissions
    result = await db.execute(
        select(FormSubmission)
        .where(FormSubmission.form_id == form_id)
        .offset(skip)
        .limit(limit)
        .order_by(FormSubmission.created_at.desc())
    )
    submissions = result.scalars().all()
    return submissions

@router.post("/{form_id}/submissions/{submission_id}/retry", response_model=FormSubmissionSchema)
async def retry_submission(
    form_id: UUID,
    submission_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Retry processing a failed form submission"""
    # Verify form ownership
    result = await db.execute(
        select(Form).where(
            Form.id == form_id,
            Form.user_id == current_user.id
        )
    )
    form = result.scalar_one_or_none()
    
    if not form:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Form not found"
        )
    
    # Get the submission
    result = await db.execute(
        select(FormSubmission).where(
            FormSubmission.id == submission_id,
            FormSubmission.form_id == form_id
        )
    )
    submission = result.scalar_one_or_none()
    
    if not submission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Submission not found"
        )
    
    if submission.status == "success":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Submission has already been processed successfully"
        )
    
    # Reset submission status and retry processing
    submission.status = "pending"
    submission.error_message = None
    submission.salesforce_id = None
    await db.commit()
    
    # Process the submission
    success = await form_submission_service.process_submission(submission, db)
    
    await db.refresh(submission)
    return submission

@router.get("/{form_id}/analytics")
async def get_form_analytics(
    form_id: UUID,
    days: int = 30,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get form analytics and statistics"""
    # Verify form ownership
    result = await db.execute(
        select(Form).where(
            Form.id == form_id,
            Form.user_id == current_user.id
        )
    )
    form = result.scalar_one_or_none()
    
    if not form:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Form not found"
        )
    
    # Calculate date range
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=days)
    
    # Get total submissions
    total_result = await db.execute(
        select(func.count(FormSubmission.id)).where(
            FormSubmission.form_id == form_id
        )
    )
    total_submissions = total_result.scalar() or 0
    
    # Get submissions in date range
    period_result = await db.execute(
        select(func.count(FormSubmission.id)).where(
            and_(
                FormSubmission.form_id == form_id,
                FormSubmission.created_at >= start_date
            )
        )
    )
    period_submissions = period_result.scalar() or 0
    
    # Get submissions by status
    status_result = await db.execute(
        select(
            FormSubmission.status,
            func.count(FormSubmission.id).label('count')
        ).where(
            FormSubmission.form_id == form_id
        ).group_by(FormSubmission.status)
    )
    status_breakdown = {row.status: row.count for row in status_result}
    
    # Get daily submissions for the period
    daily_result = await db.execute(
        select(
            func.date(FormSubmission.created_at).label('date'),
            func.count(FormSubmission.id).label('count')
        ).where(
            and_(
                FormSubmission.form_id == form_id,
                FormSubmission.created_at >= start_date
            )
        ).group_by(func.date(FormSubmission.created_at))
        .order_by(func.date(FormSubmission.created_at))
    )
    
    daily_data = []
    for row in daily_result:
        daily_data.append({
            'date': row.date.isoformat(),
            'submissions': row.count
        })
    
    # Get success rate
    success_count = status_breakdown.get('success', 0)
    success_rate = (success_count / total_submissions * 100) if total_submissions > 0 else 0
    
    return {
        'form_id': str(form_id),
        'form_title': form.title,
        'period_days': days,
        'total_submissions': total_submissions,
        'period_submissions': period_submissions,
        'success_rate': round(success_rate, 1),
        'status_breakdown': {
            'success': status_breakdown.get('success', 0),
            'failed': status_breakdown.get('failed', 0),
            'pending': status_breakdown.get('pending', 0)
        },
        'daily_submissions': daily_data,
        'created_at': form.created_at.isoformat(),
        'updated_at': form.updated_at.isoformat(),
        'is_published': form.is_published
    }

@router.get("/analytics/overview")
async def get_analytics_overview(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get overview analytics for all user forms"""
    # Get total forms
    forms_result = await db.execute(
        select(func.count(Form.id)).where(Form.user_id == current_user.id)
    )
    total_forms = forms_result.scalar() or 0
    
    # Get published forms
    published_result = await db.execute(
        select(func.count(Form.id)).where(
            and_(
                Form.user_id == current_user.id,
                Form.is_published == True
            )
        )
    )
    published_forms = published_result.scalar() or 0
    
    # Get total submissions across all forms
    total_submissions_result = await db.execute(
        select(func.count(FormSubmission.id))
        .select_from(FormSubmission)
        .join(Form, FormSubmission.form_id == Form.id)
        .where(Form.user_id == current_user.id)
    )
    total_submissions = total_submissions_result.scalar() or 0
    
    # Get submissions in last 30 days
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    recent_submissions_result = await db.execute(
        select(func.count(FormSubmission.id))
        .select_from(FormSubmission)
        .join(Form, FormSubmission.form_id == Form.id)
        .where(
            and_(
                Form.user_id == current_user.id,
                FormSubmission.created_at >= thirty_days_ago
            )
        )
    )
    recent_submissions = recent_submissions_result.scalar() or 0
    
    # Get top performing forms
    top_forms_result = await db.execute(
        select(
            Form.id,
            Form.title,
            func.count(FormSubmission.id).label('submission_count')
        )
        .select_from(Form)
        .outerjoin(FormSubmission, Form.id == FormSubmission.form_id)
        .where(Form.user_id == current_user.id)
        .group_by(Form.id, Form.title)
        .order_by(func.count(FormSubmission.id).desc())
        .limit(5)
    )
    
    top_forms = []
    for row in top_forms_result:
        top_forms.append({
            'id': str(row.id),
            'title': row.title,
            'submissions': row.submission_count
        })
    
    return {
        'total_forms': total_forms,
        'published_forms': published_forms,
        'total_submissions': total_submissions,
        'recent_submissions': recent_submissions,
        'top_forms': top_forms
    }