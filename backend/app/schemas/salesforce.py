from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from uuid import UUID

class SalesforceConnectionBase(BaseModel):
    org_id: str
    instance_url: Optional[str] = None
    is_active: bool = True

class SalesforceConnectionCreate(BaseModel):
    org_id: str
    access_token: str
    refresh_token: str
    instance_url: str

class SalesforceConnection(SalesforceConnectionBase):
    id: UUID
    user_id: UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class SalesforceObject(BaseModel):
    name: str
    label: str
    fields: list[dict]

class SalesforceField(BaseModel):
    name: str
    label: str
    type: str
    required: bool
    picklistValues: Optional[list[dict]] = None

class SalesforceFieldMapping(BaseModel):
    objectType: str
    fieldName: str
    action: str  # 'insert', 'update', 'upsert'
    externalIdField: Optional[str] = None

class SalesforceObjectMapping(BaseModel):
    objectType: str
    action: str  # 'insert', 'update', 'upsert'
    externalIdField: Optional[str] = None
    fieldMappings: dict[str, str]  # form_field_id -> salesforce_field_name

class SalesforceFormConfig(BaseModel):
    connectionId: str
    objectMappings: list[SalesforceObjectMapping]