from fastapi import APIRouter
from .endpoints import auth, users, forms, salesforce, salesforce_oauth, health, public, files

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["authentication"])
api_router.include_router(users.router, prefix="/users", tags=["users"])
api_router.include_router(forms.router, prefix="/forms", tags=["forms"])
api_router.include_router(salesforce.router, prefix="/salesforce", tags=["salesforce"])
api_router.include_router(salesforce_oauth.router, prefix="/salesforce", tags=["salesforce-oauth"])
api_router.include_router(health.router, prefix="/health", tags=["health"])
api_router.include_router(public.router, prefix="/public", tags=["public"])
api_router.include_router(files.router, prefix="/files", tags=["files"])