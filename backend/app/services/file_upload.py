import os
import uuid
import hashlib
import logging
from pathlib import Path
from typing import Optional, Dict, Any, List
from fastapi import UploadFile, HTTPException, status

from ..core.config import settings

logger = logging.getLogger(__name__)

class FileUploadService:
    """Service for handling file uploads with local and cloud storage support"""
    
    def __init__(self):
        self.upload_path = Path(settings.UPLOAD_PATH)
        self.max_file_size = settings.MAX_FILE_SIZE_MB * 1024 * 1024  # Convert MB to bytes
        self.allowed_types = set(settings.ALLOWED_FILE_TYPES)
        
        # Ensure upload directory exists
        self.upload_path.mkdir(parents=True, exist_ok=True)
        
        # Create subdirectories for organization
        for subdir in ['forms', 'temp', 'avatars']:
            (self.upload_path / subdir).mkdir(exist_ok=True)
    
    def validate_file(self, file: UploadFile) -> Dict[str, Any]:
        """Validate uploaded file against security and size constraints"""
        # Check file size
        if hasattr(file.file, 'seek') and hasattr(file.file, 'tell'):
            file.file.seek(0, 2)  # Seek to end
            file_size = file.file.tell()
            file.file.seek(0)  # Reset to beginning
            
            if file_size > self.max_file_size:
                raise HTTPException(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    detail=f"File too large. Maximum size is {settings.MAX_FILE_SIZE_MB}MB"
                )
        
        # Extract file extension
        if not file.filename:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Filename is required"
            )
        
        file_ext = file.filename.split('.')[-1].lower() if '.' in file.filename else ''
        
        # Check allowed file types
        if file_ext not in self.allowed_types:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File type '{file_ext}' not allowed. Allowed types: {', '.join(self.allowed_types)}"
            )
        
        # Basic security checks
        dangerous_extensions = {
            'exe', 'bat', 'cmd', 'scr', 'com', 'pif', 'vbs', 'js', 'jar',
            'app', 'deb', 'pkg', 'dmg', 'sh', 'php', 'asp', 'aspx'
        }
        
        if file_ext in dangerous_extensions:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File type not allowed for security reasons"
            )
        
        return {
            'filename': file.filename,
            'extension': file_ext,
            'content_type': file.content_type,
            'size': file_size if 'file_size' in locals() else None
        }
    
    async def save_file(
        self, 
        file: UploadFile, 
        form_id: Optional[str] = None,
        field_id: Optional[str] = None,
        category: str = 'forms'
    ) -> Dict[str, Any]:
        """Save uploaded file to local storage"""
        
        # Validate file
        file_info = self.validate_file(file)
        
        # Generate unique filename
        file_id = str(uuid.uuid4())
        safe_filename = self._sanitize_filename(file.filename)
        final_filename = f"{file_id}_{safe_filename}"
        
        # Determine storage path
        if category == 'forms' and form_id:
            storage_dir = self.upload_path / 'forms' / form_id
        else:
            storage_dir = self.upload_path / category
        
        storage_dir.mkdir(parents=True, exist_ok=True)
        file_path = storage_dir / final_filename
        
        try:
            # Read and save file content
            content = await file.read()
            
            # Calculate file hash for integrity checking
            file_hash = hashlib.sha256(content).hexdigest()
            
            # Write file to disk
            with open(file_path, 'wb') as f:
                f.write(content)
            
            # Get actual file size
            actual_size = len(content)
            
            logger.info(f"File saved: {file_path} ({actual_size} bytes)")
            
            return {
                'file_id': file_id,
                'original_filename': file.filename,
                'stored_filename': final_filename,
                'file_path': str(file_path),
                'relative_path': str(file_path.relative_to(self.upload_path)),
                'url': f"/api/v1/files/{category}/{form_id}/{final_filename}" if form_id else f"/api/v1/files/{category}/{final_filename}",
                'size': actual_size,
                'content_type': file.content_type,
                'extension': file_info['extension'],
                'hash': file_hash,
                'form_id': form_id,
                'field_id': field_id,
                'category': category
            }
            
        except Exception as e:
            # Clean up on error
            if file_path.exists():
                file_path.unlink()
            
            logger.error(f"Failed to save file {file.filename}: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to save file"
            )
    
    def get_file_info(self, file_id: str, category: str = 'forms', form_id: Optional[str] = None) -> Optional[Dict[str, Any]]:
        """Get information about a stored file"""
        try:
            if category == 'forms' and form_id:
                search_dir = self.upload_path / 'forms' / form_id
            else:
                search_dir = self.upload_path / category
            
            if not search_dir.exists():
                return None
            
            # Find file by ID prefix
            for file_path in search_dir.iterdir():
                if file_path.name.startswith(f"{file_id}_"):
                    stat = file_path.stat()
                    return {
                        'file_id': file_id,
                        'filename': file_path.name,
                        'path': str(file_path),
                        'size': stat.st_size,
                        'created_at': stat.st_ctime,
                        'modified_at': stat.st_mtime
                    }
            
            return None
            
        except Exception as e:
            logger.error(f"Failed to get file info for {file_id}: {e}")
            return None
    
    def delete_file(self, file_id: str, category: str = 'forms', form_id: Optional[str] = None) -> bool:
        """Delete a stored file"""
        try:
            if category == 'forms' and form_id:
                search_dir = self.upload_path / 'forms' / form_id
            else:
                search_dir = self.upload_path / category
            
            if not search_dir.exists():
                return False
            
            # Find and delete file by ID prefix
            for file_path in search_dir.iterdir():
                if file_path.name.startswith(f"{file_id}_"):
                    file_path.unlink()
                    logger.info(f"File deleted: {file_path}")
                    return True
            
            return False
            
        except Exception as e:
            logger.error(f"Failed to delete file {file_id}: {e}")
            return False
    
    def cleanup_temp_files(self, max_age_hours: int = 24):
        """Clean up temporary files older than specified age"""
        try:
            temp_dir = self.upload_path / 'temp'
            if not temp_dir.exists():
                return
            
            import time
            current_time = time.time()
            max_age_seconds = max_age_hours * 3600
            
            deleted_count = 0
            for file_path in temp_dir.iterdir():
                if file_path.is_file():
                    file_age = current_time - file_path.stat().st_mtime
                    if file_age > max_age_seconds:
                        file_path.unlink()
                        deleted_count += 1
            
            if deleted_count > 0:
                logger.info(f"Cleaned up {deleted_count} temporary files")
                
        except Exception as e:
            logger.error(f"Failed to cleanup temp files: {e}")
    
    def get_storage_stats(self) -> Dict[str, Any]:
        """Get storage usage statistics"""
        try:
            total_size = 0
            file_count = 0
            
            for root, dirs, files in os.walk(self.upload_path):
                for file in files:
                    file_path = Path(root) / file
                    total_size += file_path.stat().st_size
                    file_count += 1
            
            return {
                'total_size_bytes': total_size,
                'total_size_mb': round(total_size / (1024 * 1024), 2),
                'file_count': file_count,
                'upload_path': str(self.upload_path)
            }
            
        except Exception as e:
            logger.error(f"Failed to get storage stats: {e}")
            return {
                'total_size_bytes': 0,
                'total_size_mb': 0,
                'file_count': 0,
                'upload_path': str(self.upload_path)
            }
    
    def _sanitize_filename(self, filename: str) -> str:
        """Sanitize filename for safe storage"""
        # Remove or replace dangerous characters
        import re
        
        # Keep only alphanumeric, dots, dashes, underscores
        safe_filename = re.sub(r'[^a-zA-Z0-9._-]', '_', filename)
        
        # Limit length
        if len(safe_filename) > 100:
            name, ext = os.path.splitext(safe_filename)
            safe_filename = name[:95] + ext
        
        return safe_filename

# Global instance
file_upload_service = FileUploadService()