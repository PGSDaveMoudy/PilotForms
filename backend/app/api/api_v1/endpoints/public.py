from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from uuid import UUID
from typing import Dict, Any

from ....core.database import get_db
from ....models.form import Form, FormSubmission
from ....schemas.form import FormSubmissionCreate
from ....services.form_submission import form_submission_service

router = APIRouter()

@router.get("/forms/{form_id}")
async def get_public_form(
    form_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """Get a published form for public access"""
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
    
    # Return form data without sensitive information
    return {
        "id": str(form.id),
        "title": form.title,
        "description": form.description,
        "schema": form.schema,
        "settings": form.settings,
        "created_at": form.created_at.isoformat(),
        "updated_at": form.updated_at.isoformat()
    }

@router.post("/forms/{form_id}/submit")
async def submit_public_form(
    form_id: UUID,
    submission_data: Dict[str, Any],
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    """Submit a form publicly (no authentication required)"""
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
    
    # Basic rate limiting - could be enhanced with Redis
    # For now, we'll rely on nginx rate limiting
    
    # Create submission
    db_submission = FormSubmission(
        form_id=form_id,
        data=submission_data,
        status="pending",
        ip_address=request.client.host,
        user_agent=request.headers.get("user-agent")
    )
    
    db.add(db_submission)
    await db.commit()
    await db.refresh(db_submission)
    
    # Process submission (validate, send to Salesforce, send emails)
    try:
        await form_submission_service.process_submission(db_submission, db)
    except Exception as e:
        # Log error but don't fail the submission - it's already saved
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error processing public submission {db_submission.id}: {e}")
    
    # Return success response without sensitive data
    return {
        "success": True,
        "message": "Form submitted successfully",
        "submission_id": str(db_submission.id)
    }

@router.get("/forms/{form_id}/embed")
async def get_form_embed_code(
    form_id: UUID,
    theme: str = "light",
    width: str = "100%",
    height: str = "600px",
    db: AsyncSession = Depends(get_db)
):
    """Get embed code for a form"""
    # Verify form exists and is published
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
    
    # Generate embed code
    embed_url = f"https://your-domain.com/embed/{form_id}"
    
    iframe_code = f'''<iframe 
    src="{embed_url}?theme={theme}" 
    width="{width}" 
    height="{height}" 
    frameborder="0" 
    style="border: none; border-radius: 8px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
</iframe>'''
    
    script_code = f'''<div id="pilotform-{form_id}"></div>
<script>
(function() {{
    var iframe = document.createElement('iframe');
    iframe.src = '{embed_url}?theme={theme}';
    iframe.width = '{width}';
    iframe.height = '{height}';
    iframe.frameBorder = '0';
    iframe.style.border = 'none';
    iframe.style.borderRadius = '8px';
    iframe.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
    document.getElementById('pilotform-{form_id}').appendChild(iframe);
}})();
</script>'''
    
    return {
        "form_id": str(form_id),
        "form_title": form.title,
        "embed_url": embed_url,
        "iframe_code": iframe_code,
        "script_code": script_code,
        "direct_url": f"https://your-domain.com/form/{form_id}"
    }