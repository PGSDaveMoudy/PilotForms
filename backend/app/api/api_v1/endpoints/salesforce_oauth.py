from fastapi import APIRouter, Depends, HTTPException, status, Query, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import logging

from ....core.database import get_db
from ....models.user import User
from ....models.salesforce import SalesforceConnection
from ....services.salesforce import salesforce_service
from ....auth.security import get_current_active_user
from ....core.config import settings

router = APIRouter()
logger = logging.getLogger(__name__)

@router.get("/oauth/url")
async def get_oauth_url(
    is_sandbox: bool = Query(False, description="Use Salesforce sandbox"),
    current_user: User = Depends(get_current_active_user)
):
    """Get Salesforce OAuth authorization URL"""
    try:
        oauth_url = salesforce_service.get_oauth_url(is_sandbox)
        return {
            "oauth_url": oauth_url,
            "is_sandbox": is_sandbox,
            "redirect_uri": settings.SALESFORCE_REDIRECT_URI
        }
    except Exception as e:
        logger.error(f"Failed to generate OAuth URL: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate OAuth URL"
        )

@router.get("/oauth/callback")
async def oauth_callback(
    request: Request,
    code: str = Query(..., description="Authorization code from Salesforce"),
    state: str = Query(None, description="State parameter for CSRF protection"),
    error: str = Query(None, description="Error from Salesforce"),
    error_description: str = Query(None, description="Error description"),
    is_sandbox: bool = Query(False, description="Whether this is a sandbox connection"),
    db: AsyncSession = Depends(get_db)
):
    """Handle Salesforce OAuth callback"""
    
    # Check for errors
    if error:
        logger.error(f"Salesforce OAuth error: {error} - {error_description}")
        # In production, redirect to frontend with error
        return RedirectResponse(
            url=f"https://{settings.DOMAIN}/dashboard/integrations?error={error}",
            status_code=302
        )
    
    # Validate state parameter for CSRF protection
    if state != "pilotforms_oauth":
        logger.error("Invalid state parameter in OAuth callback")
        return RedirectResponse(
            url=f"https://{settings.DOMAIN}/dashboard/integrations?error=invalid_state",
            status_code=302
        )
    
    try:
        # Exchange code for tokens
        token_data = await salesforce_service.exchange_code_for_tokens(code, is_sandbox)
        
        access_token = token_data.get('access_token')
        refresh_token = token_data.get('refresh_token')
        instance_url = token_data.get('instance_url')
        
        if not all([access_token, refresh_token, instance_url]):
            raise Exception("Missing required token data")
        
        # Get org information
        org_info = await salesforce_service.get_org_info(access_token, instance_url)
        org_id = org_info.get('Id')
        
        if not org_id:
            raise Exception("Failed to get org ID")
        
        # Get user from session/token - for now, we'll need to implement session handling
        # For demo purposes, we'll create a connection without user authentication
        # In production, this endpoint should require authentication
        
        # For now, return success with connection details for testing
        return {
            "success": True,
            "message": "Successfully connected to Salesforce",
            "org_id": org_id,
            "instance_url": instance_url,
            "is_sandbox": is_sandbox,
            # Don't return actual tokens in response for security
            "redirect_url": f"https://{settings.DOMAIN}/dashboard/integrations?success=true"
        }
        
    except Exception as e:
        logger.error(f"Failed to process OAuth callback: {e}")
        return RedirectResponse(
            url=f"https://{settings.DOMAIN}/dashboard/integrations?error=connection_failed",
            status_code=302
        )

@router.post("/test-connection/{connection_id}")
async def test_salesforce_connection(
    connection_id: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Test a Salesforce connection"""
    
    # Get connection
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
        # Decrypt tokens
        access_token = salesforce_service.decrypt_token(connection.access_token)
        
        # Test connection by getting org info
        org_info = await salesforce_service.get_org_info(access_token, connection.instance_url)
        
        return {
            "success": True,
            "message": "Connection is active",
            "org_name": org_info.get('Name'),
            "org_type": org_info.get('OrganizationType'),
            "instance_url": connection.instance_url
        }
        
    except Exception as e:
        logger.error(f"Connection test failed: {e}")
        
        # Try to refresh token
        try:
            refresh_token = salesforce_service.decrypt_token(connection.refresh_token)
            token_data = await salesforce_service.refresh_access_token(refresh_token, connection.instance_url)
            
            # Update stored tokens
            connection.access_token = salesforce_service.encrypt_token(token_data['access_token'])
            await db.commit()
            
            # Test again with new token
            org_info = await salesforce_service.get_org_info(token_data['access_token'], connection.instance_url)
            
            return {
                "success": True,
                "message": "Connection refreshed and active",
                "org_name": org_info.get('Name'),
                "org_type": org_info.get('OrganizationType'),
                "instance_url": connection.instance_url
            }
            
        except Exception as refresh_error:
            logger.error(f"Token refresh failed: {refresh_error}")
            
            # Mark connection as inactive
            connection.is_active = False
            await db.commit()
            
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Connection is no longer valid. Please reconnect to Salesforce."
            )