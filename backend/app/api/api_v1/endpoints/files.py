from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional
from pathlib import Path
import mimetypes

from ....core.database import get_db
from ....models.user import User
from ....models.form import Form
from ....auth.security import get_current_active_user
from ....services.file_upload import file_upload_service

router = APIRouter()

@router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    form_id: Optional[str] = None,
    field_id: Optional[str] = None,
    category: str = "forms",
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Upload a file"""
    
    # If form_id is provided, verify user owns the form
    if form_id:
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
                detail="Form not found or access denied"
            )
    
    # Save file
    try:
        file_info = await file_upload_service.save_file(
            file=file,
            form_id=form_id,
            field_id=field_id,
            category=category
        )
        
        return {
            'success': True,
            'file': file_info
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Upload failed: {str(e)}"
        )

@router.post("/upload/multiple")
async def upload_multiple_files(
    files: List[UploadFile] = File(...),
    form_id: Optional[str] = None,
    field_id: Optional[str] = None,
    category: str = "forms",
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Upload multiple files"""
    
    # If form_id is provided, verify user owns the form
    if form_id:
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
                detail="Form not found or access denied"
            )
    
    # Process each file
    uploaded_files = []
    errors = []
    
    for file in files:
        try:
            file_info = await file_upload_service.save_file(
                file=file,
                form_id=form_id,
                field_id=field_id,
                category=category
            )
            uploaded_files.append(file_info)
            
        except HTTPException as e:
            errors.append({
                'filename': file.filename,
                'error': e.detail
            })
        except Exception as e:
            errors.append({
                'filename': file.filename,
                'error': str(e)
            })
    
    return {
        'success': len(uploaded_files) > 0,
        'uploaded_files': uploaded_files,
        'errors': errors,
        'total_uploaded': len(uploaded_files),
        'total_errors': len(errors)
    }

@router.get("/{category}/{filename}")
async def get_file(
    category: str,
    filename: str,
    form_id: Optional[str] = None
):
    """Serve a file for download/display"""
    
    try:
        # Construct file path
        upload_path = Path(file_upload_service.upload_path)
        
        if category == "forms" and form_id:
            file_path = upload_path / "forms" / form_id / filename
        else:
            file_path = upload_path / category / filename
        
        # Check if file exists
        if not file_path.exists() or not file_path.is_file():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="File not found"
            )
        
        # Security check - ensure file is within upload directory
        if not str(file_path.resolve()).startswith(str(upload_path.resolve())):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
        
        # Determine content type
        content_type, _ = mimetypes.guess_type(str(file_path))
        if not content_type:
            content_type = "application/octet-stream"
        
        return FileResponse(
            path=str(file_path),
            media_type=content_type,
            filename=filename
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to serve file"
        )

@router.delete("/{file_id}")
async def delete_file(
    file_id: str,
    category: str = "forms",
    form_id: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a file"""
    
    # If form_id is provided, verify user owns the form
    if form_id:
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
                detail="Form not found or access denied"
            )
    
    # Delete file
    success = file_upload_service.delete_file(
        file_id=file_id,
        category=category,
        form_id=form_id
    )
    
    if success:
        return {"success": True, "message": "File deleted successfully"}
    else:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found"
        )

@router.get("/info/{file_id}")
async def get_file_info(
    file_id: str,
    category: str = "forms",
    form_id: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get file information"""
    
    # If form_id is provided, verify user owns the form
    if form_id:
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
                detail="Form not found or access denied"
            )
    
    # Get file info
    file_info = file_upload_service.get_file_info(
        file_id=file_id,
        category=category,
        form_id=form_id
    )
    
    if file_info:
        return file_info
    else:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found"
        )

@router.get("/storage/stats")
async def get_storage_stats(
    current_user: User = Depends(get_current_active_user)
):
    """Get storage usage statistics (admin only for now)"""
    
    # TODO: Add admin check when role system is implemented
    # For now, any authenticated user can see stats
    
    stats = file_upload_service.get_storage_stats()
    return stats

@router.post("/cleanup/temp")
async def cleanup_temp_files(
    max_age_hours: int = 24,
    current_user: User = Depends(get_current_active_user)
):
    """Clean up temporary files (admin only)"""
    
    # TODO: Add admin check when role system is implemented
    
    file_upload_service.cleanup_temp_files(max_age_hours)
    return {"success": True, "message": f"Cleaned up temporary files older than {max_age_hours} hours"}