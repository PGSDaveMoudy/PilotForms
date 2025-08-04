from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
from uuid import UUID

class EmailLogBase(BaseModel):
    recipient_email: EmailStr
    subject: Optional[str] = None

class EmailLog(EmailLogBase):
    id: UUID
    form_id: Optional[UUID]
    submission_id: Optional[UUID]
    status: str
    error_message: Optional[str]
    sent_at: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True

class OTPCodeBase(BaseModel):
    email: EmailStr
    code: str

class OTPRequest(BaseModel):
    email: EmailStr

class OTPVerify(BaseModel):
    email: EmailStr
    code: str

class OTPCode(OTPCodeBase):
    id: UUID
    expires_at: datetime
    is_used: bool
    created_at: datetime

    class Config:
        from_attributes = True