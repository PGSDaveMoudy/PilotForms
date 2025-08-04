from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import timedelta

from ....core.database import get_db
from ....core.config import settings
from ....models.user import User
from ....schemas.user import UserCreate, User as UserSchema
from ....schemas.token import Token
from ....schemas.email import OTPRequest, OTPVerify
from ....auth.security import (
    create_access_token, 
    create_refresh_token, 
    verify_password, 
    get_password_hash,
    get_current_user
)
from ....services.email import email_service
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

@router.post("/register", response_model=UserSchema)
async def register(
    user_data: UserCreate,
    db: AsyncSession = Depends(get_db)
):
    """Register a new user"""
    # Check if user already exists
    result = await db.execute(select(User).where(User.email == user_data.email))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User with this email already exists"
        )
    
    # Create new user
    hashed_password = get_password_hash(user_data.password)
    db_user = User(
        email=user_data.email,
        hashed_password=hashed_password,
        full_name=user_data.full_name,
        is_active=True,
        is_superuser=False
    )
    
    db.add(db_user)
    await db.commit()
    await db.refresh(db_user)
    
    return db_user

@router.post("/login", response_model=Token)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db)
):
    """Login user and return JWT tokens"""
    # Get user
    result = await db.execute(select(User).where(User.email == form_data.username))
    user = result.scalar_one_or_none()
    
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User account is disabled"
        )
    
    # Create tokens
    access_token = create_access_token(user.id)
    refresh_token = create_refresh_token(user.id)
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer"
    }

@router.get("/me", response_model=UserSchema)
async def get_current_user_info(
    current_user: User = Depends(get_current_user)
):
    """Get current user information"""
    return current_user

@router.post("/refresh", response_model=Token)
async def refresh_token(
    current_user: User = Depends(get_current_user)
):
    """Refresh access token"""
    access_token = create_access_token(current_user.id)
    refresh_token = create_refresh_token(current_user.id)
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer"
    }

@router.post("/request-otp")
async def request_otp(
    otp_request: OTPRequest,
    db: AsyncSession = Depends(get_db)
):
    """Request OTP code for email verification"""
    try:
        # Generate OTP code
        otp_code = await email_service.generate_otp_code(
            email=otp_request.email,
            db=db
        )
        
        # Send OTP via email
        success = await email_service.send_otp_email(
            email=otp_request.email,
            otp_code=otp_code,
            db=db
        )
        
        if success:
            return {"message": "OTP code sent successfully"}
        else:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to send OTP code"
            )
    
    except Exception as e:
        logger.error(f"Failed to request OTP for {otp_request.email}: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to send OTP code"
        )

@router.post("/verify-otp", response_model=Token)
async def verify_otp(
    otp_verify: OTPVerify,
    db: AsyncSession = Depends(get_db)
):
    """Verify OTP code and return tokens"""
    # Verify OTP
    is_valid = await email_service.verify_otp_code(
        email=otp_verify.email,
        code=otp_verify.code,
        db=db
    )
    
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP code"
        )
    
    # Check if user exists, create if not
    result = await db.execute(
        select(User).where(User.email == otp_verify.email)
    )
    user = result.scalar_one_or_none()
    
    if not user:
        # Create user with OTP verification
        user = User(
            email=otp_verify.email,
            hashed_password="",  # No password for OTP users
            is_active=True,
            is_superuser=False
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
    
    # Create tokens
    access_token = create_access_token(user.id)
    refresh_token = create_refresh_token(user.id)
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer"
    }