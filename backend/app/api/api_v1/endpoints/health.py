from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
import time
import redis.asyncio as redis

from ....core.database import get_db
from ....core.config import settings

router = APIRouter()

@router.get("/")
async def health_check():
    """Basic health check"""
    return {
        "status": "healthy",
        "timestamp": time.time(),
        "app": settings.APP_NAME,
        "domain": settings.DOMAIN
    }

@router.get("/detailed")
async def detailed_health_check(db: AsyncSession = Depends(get_db)):
    """Detailed health check including database and external services"""
    health_status = {
        "status": "healthy",
        "timestamp": time.time(),
        "app": settings.APP_NAME,
        "domain": settings.DOMAIN,
        "services": {}
    }
    
    # Check database connection
    try:
        await db.execute(text("SELECT 1"))
        health_status["services"]["database"] = {"status": "healthy"}
    except Exception as e:
        health_status["services"]["database"] = {"status": "unhealthy", "error": str(e)}
        health_status["status"] = "unhealthy"
    
    # Check Redis connection
    try:
        redis_client = redis.from_url(settings.REDIS_URL)
        await redis_client.ping()
        await redis_client.close()
        health_status["services"]["redis"] = {"status": "healthy"}
    except Exception as e:
        health_status["services"]["redis"] = {"status": "unhealthy", "error": str(e)}
        health_status["status"] = "degraded"  # Redis is not critical for basic functionality
    
    # Check SMTP configuration (basic check)
    smtp_config = {
        "host": settings.SMTP_HOST,
        "port": settings.SMTP_PORT,
        "configured": bool(settings.SMTP_USERNAME)
    }
    health_status["services"]["smtp"] = {"status": "configured" if smtp_config["configured"] else "not_configured", "config": smtp_config}
    
    # Check Salesforce configuration
    sf_config = {
        "client_id_configured": bool(settings.SALESFORCE_CLIENT_ID),
        "client_secret_configured": bool(settings.SALESFORCE_CLIENT_SECRET),
        "redirect_uri_configured": bool(settings.SALESFORCE_REDIRECT_URI)
    }
    health_status["services"]["salesforce"] = {"status": "configured" if all(sf_config.values()) else "not_configured", "config": sf_config}
    
    return health_status