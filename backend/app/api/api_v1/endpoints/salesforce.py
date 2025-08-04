from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List
import logging

from ....core.database import get_db
from ....models.user import User
from ....models.salesforce import SalesforceConnection
from ....schemas.salesforce import (
    SalesforceConnection as SalesforceConnectionSchema,
    SalesforceConnectionCreate,
    SalesforceObject,
    SalesforceField,
    SalesforceFormConfig
)
from ....auth.security import get_current_active_user
from ....services.salesforce import salesforce_service

logger = logging.getLogger(__name__)

router = APIRouter()

@router.post("/connect", response_model=SalesforceConnectionSchema)
async def connect_salesforce(
    connection_data: SalesforceConnectionCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Connect to Salesforce org"""
    try:
        # Encrypt tokens before storing
        encrypted_access_token = salesforce_service.encrypt_token(connection_data.access_token)
        encrypted_refresh_token = salesforce_service.encrypt_token(connection_data.refresh_token)
        
        # Check if connection already exists
        result = await db.execute(
            select(SalesforceConnection).where(
                SalesforceConnection.user_id == current_user.id,
                SalesforceConnection.org_id == connection_data.org_id
            )
        )
        existing_connection = result.scalar_one_or_none()
        
        if existing_connection:
            # Update existing connection
            existing_connection.access_token = encrypted_access_token
            existing_connection.refresh_token = encrypted_refresh_token
            existing_connection.instance_url = connection_data.instance_url
            existing_connection.is_active = True
            await db.commit()
            await db.refresh(existing_connection)
            return existing_connection
        
        # Create new connection
        db_connection = SalesforceConnection(
            user_id=current_user.id,
            org_id=connection_data.org_id,
            access_token=encrypted_access_token,
            refresh_token=encrypted_refresh_token,
            instance_url=connection_data.instance_url,
            is_active=True
        )
        
        db.add(db_connection)
        await db.commit()
        await db.refresh(db_connection)
        
        return db_connection
    
    except Exception as e:
        logger.error(f"Failed to connect to Salesforce: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to connect to Salesforce"
        )

@router.get("/connections", response_model=List[SalesforceConnectionSchema])
async def get_salesforce_connections(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get user's Salesforce connections"""
    result = await db.execute(
        select(SalesforceConnection).where(
            SalesforceConnection.user_id == current_user.id,
            SalesforceConnection.is_active == True
        )
    )
    connections = result.scalars().all()
    return connections

@router.delete("/connections/{connection_id}")
async def disconnect_salesforce(
    connection_id: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Disconnect from Salesforce org"""
    result = await db.execute(
        select(SalesforceConnection).where(
            SalesforceConnection.id == connection_id,
            SalesforceConnection.user_id == current_user.id
        )
    )
    connection = result.scalar_one_or_none()
    
    if not connection:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Connection not found"
        )
    
    connection.is_active = False
    await db.commit()
    return {"message": "Disconnected from Salesforce"}

@router.get("/objects/{connection_id}", response_model=List[SalesforceObject])
async def get_salesforce_objects(
    connection_id: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get Salesforce objects for a connection"""
    # Verify connection ownership
    result = await db.execute(
        select(SalesforceConnection).where(
            SalesforceConnection.id == connection_id,
            SalesforceConnection.user_id == current_user.id,
            SalesforceConnection.is_active == True
        )
    )
    connection = result.scalar_one_or_none()
    
    if not connection:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Connection not found"
        )
    
    try:
        # Decrypt access token
        access_token = salesforce_service.decrypt_token(connection.access_token)
        
        # Get Salesforce objects
        sobjects = await salesforce_service.get_sobjects(access_token, connection.instance_url)
        
        # Filter to commonly used objects and format response
        common_objects = ['Account', 'Contact', 'Lead', 'Opportunity', 'Case', 'Campaign']
        filtered_objects = []
        
        for sobject in sobjects:
            if sobject.get('name') in common_objects and sobject.get('createable'):
                # Get detailed field information
                try:
                    describe_result = await salesforce_service.get_sobject_describe(
                        access_token, connection.instance_url, sobject['name']
                    )
                    
                    # Format fields
                    fields = []
                    for field in describe_result.get('fields', []):
                        if field.get('createable') and not field.get('calculated'):
                            field_info = {
                                "name": field['name'],
                                "label": field['label'],
                                "type": field['type'],
                                "required": not field.get('nillable', True) and not field.get('defaultedOnCreate', False)
                            }
                            
                            # Add picklist values if applicable
                            if field['type'] == 'picklist' and field.get('picklistValues'):
                                field_info['picklistValues'] = [
                                    {"label": pv['label'], "value": pv['value']} 
                                    for pv in field['picklistValues'] if pv.get('active')
                                ]
                            
                            fields.append(field_info)
                    
                    filtered_objects.append({
                        "name": sobject['name'],
                        "label": sobject['label'],
                        "fields": fields
                    })
                    
                except Exception as describe_error:
                    logger.warning(f"Failed to describe {sobject['name']}: {describe_error}")
                    continue
        
        return filtered_objects
        
    except Exception as e:
        logger.error(f"Failed to get Salesforce objects: {e}")
        
        # Try to refresh token
        try:
            refresh_token = salesforce_service.decrypt_token(connection.refresh_token)
            token_data = await salesforce_service.refresh_access_token(refresh_token, connection.instance_url)
            
            # Update stored token
            connection.access_token = salesforce_service.encrypt_token(token_data['access_token'])
            await db.commit()
            
            # Retry with new token
            sobjects = await salesforce_service.get_sobjects(token_data['access_token'], connection.instance_url)
            
            # Return simplified list on refresh
            common_objects = ['Account', 'Contact', 'Lead']
            return [
                {"name": obj, "label": obj, "fields": []}
                for obj in common_objects
            ]
            
        except Exception as refresh_error:
            logger.error(f"Token refresh failed: {refresh_error}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Connection is no longer valid. Please reconnect to Salesforce."
            )

@router.get("/objects/{connection_id}/{object_name}/fields", response_model=List[SalesforceField])
async def get_salesforce_object_fields(
    connection_id: str,
    object_name: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Get fields for a specific Salesforce object"""
    # Verify connection ownership
    result = await db.execute(
        select(SalesforceConnection).where(
            SalesforceConnection.id == connection_id,
            SalesforceConnection.user_id == current_user.id,
            SalesforceConnection.is_active == True
        )
    )
    connection = result.scalar_one_or_none()
    
    if not connection:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Connection not found"
        )
    
    try:
        # Decrypt access token
        access_token = salesforce_service.decrypt_token(connection.access_token)
        
        # Get detailed object information
        describe_result = await salesforce_service.get_sobject_describe(
            access_token, connection.instance_url, object_name
        )
        
        # Format fields for response
        fields = []
        for field in describe_result.get('fields', []):
            if field.get('createable') and not field.get('calculated'):
                field_info = {
                    "name": field['name'],
                    "label": field['label'],
                    "type": field['type'],
                    "required": not field.get('nillable', True) and not field.get('defaultedOnCreate', False)
                }
                
                # Add picklist values if applicable
                if field['type'] == 'picklist' and field.get('picklistValues'):
                    field_info['picklistValues'] = [
                        {"label": pv['label'], "value": pv['value']} 
                        for pv in field['picklistValues'] if pv.get('active')
                    ]
                
                fields.append(field_info)
        
        return fields
        
    except Exception as e:
        logger.error(f"Failed to get Salesforce object fields: {e}")
        
        # Try to refresh token
        try:
            refresh_token = salesforce_service.decrypt_token(connection.refresh_token)
            token_data = await salesforce_service.refresh_access_token(refresh_token, connection.instance_url)
            
            # Update stored token
            connection.access_token = salesforce_service.encrypt_token(token_data['access_token'])
            await db.commit()
            
            # Retry with new token
            describe_result = await salesforce_service.get_sobject_describe(
                token_data['access_token'], connection.instance_url, object_name
            )
            
            # Format fields for response (simplified retry)
            fields = []
            for field in describe_result.get('fields', []):
                if field.get('createable') and not field.get('calculated'):
                    fields.append({
                        "name": field['name'],
                        "label": field['label'],
                        "type": field['type'],
                        "required": not field.get('nillable', True) and not field.get('defaultedOnCreate', False)
                    })
            
            return fields
            
        except Exception as refresh_error:
            logger.error(f"Token refresh failed: {refresh_error}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Connection is no longer valid. Please reconnect to Salesforce."
            )