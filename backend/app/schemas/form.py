from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from datetime import datetime
from uuid import UUID

class FormBase(BaseModel):
    title: str
    description: Optional[str] = None
    is_published: bool = False

class FormCreate(FormBase):
    schema: Dict[str, Any]  # Form field configuration
    salesforce_config: Optional[Dict[str, Any]] = None
    email_config: Optional[Dict[str, Any]] = None
    settings: Dict[str, Any] = {}

class FormUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    schema: Optional[Dict[str, Any]] = None
    salesforce_config: Optional[Dict[str, Any]] = None
    email_config: Optional[Dict[str, Any]] = None
    settings: Optional[Dict[str, Any]] = None
    is_published: Optional[bool] = None

class Form(FormBase):
    id: UUID
    user_id: UUID
    schema: Dict[str, Any]
    salesforce_config: Optional[Dict[str, Any]]
    email_config: Optional[Dict[str, Any]]
    settings: Dict[str, Any]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class FormSubmissionBase(BaseModel):
    data: Dict[str, Any]

class FormSubmissionCreate(FormSubmissionBase):
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None

class FormSubmission(FormSubmissionBase):
    id: UUID
    form_id: UUID
    salesforce_id: Optional[str]
    status: str
    error_message: Optional[str]
    ip_address: Optional[str]
    user_agent: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True