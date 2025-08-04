import httpx
from typing import Dict, Any, List, Optional
from urllib.parse import urlencode
import base64
import json
from cryptography.fernet import Fernet
from ..core.config import settings

class SalesforceService:
    """Service for Salesforce API integration"""
    
    def __init__(self):
        self.client_id = settings.SALESFORCE_CLIENT_ID
        self.client_secret = settings.SALESFORCE_CLIENT_SECRET
        self.redirect_uri = settings.SALESFORCE_REDIRECT_URI
        self.sandbox_url = "https://test.salesforce.com"
        self.production_url = "https://login.salesforce.com"
        
        # Initialize encryption key for storing tokens
        self.encryption_key = settings.JWT_SECRET_KEY.encode()[:32]  # Use first 32 chars
        self.encryption_key = base64.urlsafe_b64encode(self.encryption_key.ljust(32)[:32])
        self.cipher = Fernet(self.encryption_key)
    
    def get_oauth_url(self, is_sandbox: bool = False) -> str:
        """Generate Salesforce OAuth authorization URL"""
        base_url = self.sandbox_url if is_sandbox else self.production_url
        
        params = {
            'response_type': 'code',
            'client_id': self.client_id,
            'redirect_uri': self.redirect_uri,
            'scope': 'api refresh_token offline_access',
            'state': 'pilotforms_oauth',  # Add CSRF protection
        }
        
        return f"{base_url}/services/oauth2/authorize?{urlencode(params)}"
    
    async def exchange_code_for_tokens(self, code: str, is_sandbox: bool = False) -> Dict[str, Any]:
        """Exchange authorization code for access and refresh tokens"""
        base_url = self.sandbox_url if is_sandbox else self.production_url
        token_url = f"{base_url}/services/oauth2/token"
        
        data = {
            'grant_type': 'authorization_code',
            'client_id': self.client_id,
            'client_secret': self.client_secret,
            'redirect_uri': self.redirect_uri,
            'code': code
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                token_url,
                data=data,
                headers={'Content-Type': 'application/x-www-form-urlencoded'}
            )
            
            if response.status_code != 200:
                raise Exception(f"Failed to exchange code for tokens: {response.text}")
            
            return response.json()
    
    async def refresh_access_token(self, refresh_token: str, instance_url: str) -> Dict[str, Any]:
        """Refresh access token using refresh token"""
        token_url = f"{instance_url}/services/oauth2/token"
        
        data = {
            'grant_type': 'refresh_token',
            'client_id': self.client_id,
            'client_secret': self.client_secret,
            'refresh_token': refresh_token
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                token_url,
                data=data,
                headers={'Content-Type': 'application/x-www-form-urlencoded'}
            )
            
            if response.status_code != 200:
                raise Exception(f"Failed to refresh token: {response.text}")
            
            return response.json()
    
    def encrypt_token(self, token: str) -> str:
        """Encrypt token for secure storage"""
        return self.cipher.encrypt(token.encode()).decode()
    
    def decrypt_token(self, encrypted_token: str) -> str:
        """Decrypt token for use"""
        return self.cipher.decrypt(encrypted_token.encode()).decode()
    
    async def get_org_info(self, access_token: str, instance_url: str) -> Dict[str, Any]:
        """Get Salesforce org information"""
        headers = {
            'Authorization': f'Bearer {access_token}',
            'Content-Type': 'application/json'
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{instance_url}/services/data/v58.0/sobjects/Organization/",
                headers=headers
            )
            
            if response.status_code != 200:
                raise Exception(f"Failed to get org info: {response.text}")
            
            return response.json()
    
    async def get_sobjects(self, access_token: str, instance_url: str) -> List[Dict[str, Any]]:
        """Get list of Salesforce objects"""
        headers = {
            'Authorization': f'Bearer {access_token}',
            'Content-Type': 'application/json'
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{instance_url}/services/data/v58.0/sobjects/",
                headers=headers
            )
            
            if response.status_code != 200:
                raise Exception(f"Failed to get sobjects: {response.text}")
            
            return response.json().get('sobjects', [])
    
    async def get_sobject_describe(self, access_token: str, instance_url: str, sobject_name: str) -> Dict[str, Any]:
        """Get detailed information about a specific Salesforce object"""
        headers = {
            'Authorization': f'Bearer {access_token}',
            'Content-Type': 'application/json'
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{instance_url}/services/data/v58.0/sobjects/{sobject_name}/describe/",
                headers=headers
            )
            
            if response.status_code != 200:
                raise Exception(f"Failed to describe sobject {sobject_name}: {response.text}")
            
            return response.json()
    
    async def create_record(self, access_token: str, instance_url: str, sobject_name: str, data: Dict[str, Any]) -> str:
        """Create a new record in Salesforce"""
        headers = {
            'Authorization': f'Bearer {access_token}',
            'Content-Type': 'application/json'
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{instance_url}/services/data/v58.0/sobjects/{sobject_name}/",
                headers=headers,
                json=data
            )
            
            if response.status_code not in [200, 201]:
                raise Exception(f"Failed to create {sobject_name} record: {response.text}")
            
            result = response.json()
            return result.get('id')
    
    async def update_record(self, access_token: str, instance_url: str, sobject_name: str, record_id: str, data: Dict[str, Any]) -> bool:
        """Update a record in Salesforce"""
        headers = {
            'Authorization': f'Bearer {access_token}',
            'Content-Type': 'application/json'
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.patch(
                f"{instance_url}/services/data/v58.0/sobjects/{sobject_name}/{record_id}",
                headers=headers,
                json=data
            )
            
            if response.status_code != 204:
                raise Exception(f"Failed to update {sobject_name} record: {response.text}")
            
            return True
    
    async def upsert_record(self, access_token: str, instance_url: str, sobject_name: str, external_id_field: str, external_id_value: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """Upsert a record in Salesforce using external ID"""
        headers = {
            'Authorization': f'Bearer {access_token}',
            'Content-Type': 'application/json'
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.patch(
                f"{instance_url}/services/data/v58.0/sobjects/{sobject_name}/{external_id_field}/{external_id_value}",
                headers=headers,
                json=data
            )
            
            if response.status_code not in [200, 201]:
                raise Exception(f"Failed to upsert {sobject_name} record: {response.text}")
            
            result = response.json()
            return {
                'id': result.get('id'),
                'created': response.status_code == 201
            }

# Global instance
salesforce_service = SalesforceService()