import React, { useState, useRef, useCallback } from 'react';
import { Upload, X, File, AlertCircle, CheckCircle } from 'lucide-react';
import { Button } from './Button';

interface UploadedFile {
  file_id: string;
  original_filename: string;
  url: string;
  size: number;
  content_type: string;
}

interface FileUploadProps {
  multiple?: boolean;
  accept?: string;
  maxSize?: number; // in MB
  maxFiles?: number;
  onUpload?: (files: UploadedFile[]) => void;
  onError?: (error: string) => void;
  formId?: string;
  fieldId?: string;
  disabled?: boolean;
  className?: string;
}

export function FileUpload({
  multiple = false,
  accept,
  maxSize = 10,
  maxFiles = 5,
  onUpload,
  onError,
  formId,
  fieldId,
  disabled = false,
  className = ''
}: FileUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const validateFile = (file: File) => {
    // Check file size
    if (file.size > maxSize * 1024 * 1024) {
      throw new Error(`File "${file.name}" is too large. Maximum size is ${maxSize}MB.`);
    }

    // Check file type if accept is specified
    if (accept) {
      const acceptedTypes = accept.split(',').map(type => type.trim());
      const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
      const mimeType = file.type;

      const isAccepted = acceptedTypes.some(acceptedType => {
        if (acceptedType.startsWith('.')) {
          return fileExtension === acceptedType.toLowerCase();
        } else {
          return mimeType.match(acceptedType.replace('*', '.*'));
        }
      });

      if (!isAccepted) {
        throw new Error(`File type "${fileExtension}" is not allowed.`);
      }
    }

    return true;
  };

  const uploadFiles = async (files: FileList) => {
    if (disabled) return;

    try {
      setUploading(true);

      // Validate file count
      if (!multiple && files.length > 1) {
        throw new Error('Only one file is allowed.');
      }

      if (files.length > maxFiles) {
        throw new Error(`Maximum ${maxFiles} files allowed.`);
      }

      // Validate each file
      Array.from(files).forEach(validateFile);

      // Prepare form data
      const formData = new FormData();
      
      if (multiple) {
        Array.from(files).forEach(file => {
          formData.append('files', file);
        });
      } else {
        formData.append('file', files[0]);
      }

      if (formId) formData.append('form_id', formId);
      if (fieldId) formData.append('field_id', fieldId);

      // Upload files
      const endpoint = multiple ? '/api/v1/files/upload/multiple' : '/api/v1/files/upload';
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: formData
      });

      const result = await response.json();

      if (response.ok && result.success) {
        const newFiles = multiple ? result.uploaded_files : [result.file];
        const updatedFiles = multiple ? [...uploadedFiles, ...newFiles] : newFiles;
        
        setUploadedFiles(updatedFiles);
        onUpload?.(updatedFiles);

        // Show errors if any files failed in multiple upload
        if (multiple && result.errors?.length > 0) {
          const errorMessages = result.errors.map((err: any) => 
            `${err.filename}: ${err.error}`
          ).join(', ');
          onError?.(`Some files failed to upload: ${errorMessages}`);
        }
      } else {
        throw new Error(result.detail || 'Upload failed');
      }
    } catch (error) {
      onError?.(error instanceof Error ? error.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      uploadFiles(e.target.files);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      uploadFiles(e.dataTransfer.files);
    }
  }, [uploadFiles]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const removeFile = async (fileId: string) => {
    try {
      const response = await fetch(`/api/v1/files/${fileId}?form_id=${formId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const updatedFiles = uploadedFiles.filter(f => f.file_id !== fileId);
        setUploadedFiles(updatedFiles);
        onUpload?.(updatedFiles);
      } else {
        throw new Error('Failed to delete file');
      }
    } catch (error) {
      onError?.(error instanceof Error ? error.message : 'Failed to delete file');
    }
  };

  const triggerFileSelect = () => {
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Upload Area */}
      <div
        className={`
          border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer
          ${dragOver ? 'border-primary-400 bg-primary-50' : 'border-gray-300'}
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-primary-400 hover:bg-primary-50'}
        `}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={triggerFileSelect}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple={multiple}
          accept={accept}
          onChange={handleFileSelect}
          disabled={disabled}
          className="hidden"
        />

        {uploading ? (
          <div className="space-y-2">
            <div className="animate-spin w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full mx-auto"></div>
            <p className="text-gray-600">Uploading...</p>
          </div>
        ) : (
          <div className="space-y-2">
            <Upload className="w-8 h-8 text-gray-400 mx-auto" />
            <div>
              <p className="text-gray-600">
                {multiple ? 'Drop files here or click to select' : 'Drop file here or click to select'}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {accept && `Accepted formats: ${accept}`}
                {maxSize && ` • Max size: ${maxSize}MB`}
                {multiple && maxFiles && ` • Max ${maxFiles} files`}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Uploaded Files List */}
      {uploadedFiles.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700">
            Uploaded Files ({uploadedFiles.length})
          </h4>
          {uploadedFiles.map((file) => (
            <div
              key={file.file_id}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
            >
              <div className="flex items-center gap-3">
                <File className="w-4 h-4 text-gray-500" />
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {file.original_filename}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatFileSize(file.size)} • {file.content_type}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile(file.file_id);
                  }}
                  disabled={disabled}
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}