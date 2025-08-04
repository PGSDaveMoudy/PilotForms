from pydantic_settings import BaseSettings
from typing import List, Optional
import os

class Settings(BaseSettings):
    # App Configuration
    APP_NAME: str = "PilotForms"
    DOMAIN: str = "www.portwoodglobalsolutions.com"
    API_V1_STR: str = "/api/v1"
    DEBUG: bool = False
    ENVIRONMENT: str = "production"
    
    # Database Configuration
    DATABASE_URL: str = "postgresql://pilotforms:your_password@localhost:5432/pilotforms"
    
    # Redis Configuration
    REDIS_URL: str = "redis://localhost:6379"
    
    # JWT Configuration
    JWT_SECRET_KEY: str = "your-super-secret-jwt-key-change-this"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # CORS Configuration
    BACKEND_CORS_ORIGINS: List[str] = ["https://www.portwoodglobalsolutions.com"]
    
    # Salesforce Configuration
    SALESFORCE_CLIENT_ID: Optional[str] = None
    SALESFORCE_CLIENT_SECRET: Optional[str] = None
    SALESFORCE_REDIRECT_URI: Optional[str] = None
    
    # SMTP Configuration
    SMTP_HOST: str = "localhost"
    SMTP_PORT: int = 587
    SMTP_USERNAME: str = "forms@portwoodglobalsolutions.com"
    SMTP_PASSWORD: Optional[str] = None
    SMTP_USE_TLS: bool = True
    SMTP_FROM_EMAIL: str = "forms@portwoodglobalsolutions.com"
    DEFAULT_FROM_EMAIL: str = "forms@portwoodglobalsolutions.com"
    
    # File Upload Configuration
    MAX_FILE_SIZE_MB: int = 10
    UPLOAD_PATH: str = "/var/www/pilotforms/uploads"
    ALLOWED_FILE_TYPES: List[str] = ["jpg", "jpeg", "png", "pdf", "doc", "docx", "txt"]
    
    # Security Configuration
    RATE_LIMIT_PER_MINUTE: int = 60
    CAPTCHA_SECRET_KEY: Optional[str] = None
    
    # First superuser
    FIRST_SUPERUSER_EMAIL: Optional[str] = None
    FIRST_SUPERUSER_PASSWORD: Optional[str] = None

    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()