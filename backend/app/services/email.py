import smtplib
import secrets
import logging
from datetime import datetime, timedelta
from typing import Optional, Dict, Any
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from ..core.config import settings
from ..models.email import EmailLog, OTPCode

logger = logging.getLogger(__name__)

class EmailService:
    """Service for sending emails and managing OTP codes"""
    
    def __init__(self):
        # Default SMTP settings (can be overridden per form)
        self.default_smtp = {
            'host': settings.SMTP_HOST,
            'port': settings.SMTP_PORT,
            'username': settings.SMTP_USERNAME,
            'password': settings.SMTP_PASSWORD,
            'use_tls': settings.SMTP_USE_TLS,
            'from_email': settings.SMTP_FROM_EMAIL
        }
    
    async def send_email(
        self,
        recipient_email: str,
        subject: str,
        html_content: str,
        text_content: Optional[str] = None,
        smtp_config: Optional[Dict[str, Any]] = None,
        db: Optional[AsyncSession] = None,
        form_id: Optional[str] = None,
        submission_id: Optional[str] = None
    ) -> bool:
        """Send an email using SMTP"""
        
        # Log email attempt
        email_log = None
        if db:
            email_log = EmailLog(
                form_id=form_id,
                submission_id=submission_id,
                recipient_email=recipient_email,
                subject=subject,
                status="pending"
            )
            db.add(email_log)
            await db.commit()
            await db.refresh(email_log)
        
        try:
            # Use provided SMTP config or default
            config = smtp_config or self.default_smtp
            
            # Validate SMTP configuration
            if not all([config.get('host'), config.get('port'), config.get('from_email')]):
                raise Exception("Incomplete SMTP configuration")
            
            # Create message
            msg = MIMEMultipart('alternative')
            msg['Subject'] = subject
            msg['From'] = config['from_email']
            msg['To'] = recipient_email
            
            # Add text and HTML parts
            if text_content:
                text_part = MIMEText(text_content, 'plain')
                msg.attach(text_part)
            
            html_part = MIMEText(html_content, 'html')
            msg.attach(html_part)
            
            # Connect to SMTP server and send
            server = None
            try:
                server = smtplib.SMTP(config['host'], config['port'])
                
                if config.get('use_tls', True):
                    server.starttls()
                
                if config.get('username') and config.get('password'):
                    server.login(config['username'], config['password'])
                
                server.send_message(msg)
                
                # Update log on success
                if email_log and db:
                    email_log.status = "sent"
                    email_log.sent_at = datetime.utcnow()
                    await db.commit()
                
                logger.info(f"Email sent successfully to {recipient_email}")
                return True
                
            finally:
                if server:
                    server.quit()
        
        except Exception as e:
            error_msg = str(e)
            logger.error(f"Failed to send email to {recipient_email}: {error_msg}")
            
            # Update log on failure
            if email_log and db:
                email_log.status = "failed"
                email_log.error_message = error_msg
                await db.commit()
            
            return False
    
    async def generate_otp_code(
        self,
        email: str,
        db: AsyncSession,
        expires_in_minutes: int = 10
    ) -> str:
        """Generate and store a new OTP code"""
        
        # Invalidate any existing OTP codes for this email
        result = await db.execute(
            select(OTPCode).where(
                and_(
                    OTPCode.email == email,
                    OTPCode.is_used == False,
                    OTPCode.expires_at > datetime.utcnow()
                )
            )
        )
        existing_codes = result.scalars().all()
        
        for code in existing_codes:
            code.is_used = True
        
        # Generate new 6-digit code
        otp_code = f"{secrets.randbelow(900000) + 100000:06d}"
        
        # Store in database
        otp_record = OTPCode(
            email=email,
            code=otp_code,
            expires_at=datetime.utcnow() + timedelta(minutes=expires_in_minutes)
        )
        
        db.add(otp_record)
        await db.commit()
        
        return otp_code
    
    async def verify_otp_code(
        self,
        email: str,
        code: str,
        db: AsyncSession
    ) -> bool:
        """Verify an OTP code"""
        
        result = await db.execute(
            select(OTPCode).where(
                and_(
                    OTPCode.email == email,
                    OTPCode.code == code,
                    OTPCode.is_used == False,
                    OTPCode.expires_at > datetime.utcnow()
                )
            )
        )
        otp_record = result.scalar_one_or_none()
        
        if otp_record:
            # Mark as used
            otp_record.is_used = True
            await db.commit()
            return True
        
        return False
    
    async def send_otp_email(
        self,
        email: str,
        otp_code: str,
        db: Optional[AsyncSession] = None,
        smtp_config: Optional[Dict[str, Any]] = None
    ) -> bool:
        """Send OTP code via email"""
        
        subject = "Your verification code"
        
        html_content = f"""
        <html>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #0284c7;">Verification Code</h2>
            <p>Your verification code is:</p>
            <div style="background-color: #f0f9ff; border: 2px solid #0284c7; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center;">
                <h1 style="font-size: 32px; letter-spacing: 5px; margin: 0; color: #0284c7;">{otp_code}</h1>
            </div>
            <p>This code will expire in 10 minutes.</p>
            <p>If you didn't request this code, you can safely ignore this email.</p>
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
            <p style="color: #6b7280; font-size: 14px;">This email was sent from PilotForms</p>
        </body>
        </html>
        """
        
        text_content = f"""
        Verification Code
        
        Your verification code is: {otp_code}
        
        This code will expire in 10 minutes.
        
        If you didn't request this code, you can safely ignore this email.
        """
        
        return await self.send_email(
            recipient_email=email,
            subject=subject,
            html_content=html_content,
            text_content=text_content,
            smtp_config=smtp_config,
            db=db
        )
    
    async def send_form_notification(
        self,
        recipient_email: str,
        form_title: str,
        submission_data: Dict[str, Any],
        form_id: str,
        submission_id: str,
        db: Optional[AsyncSession] = None,
        smtp_config: Optional[Dict[str, Any]] = None
    ) -> bool:
        """Send form submission notification email"""
        
        subject = f"New form submission: {form_title}"
        
        # Build submission details HTML
        submission_html = ""
        for field_name, value in submission_data.items():
            if isinstance(value, list):
                value = ", ".join(str(v) for v in value)
            submission_html += f"""
            <tr>
                <td style="padding: 8px 12px; border-bottom: 1px solid #e5e7eb; font-weight: 500;">{field_name}</td>
                <td style="padding: 8px 12px; border-bottom: 1px solid #e5e7eb;">{value}</td>
            </tr>
            """
        
        html_content = f"""
        <html>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #0284c7;">New Form Submission</h2>
            <p>You have received a new submission for the form: <strong>{form_title}</strong></p>
            
            <div style="background-color: #f9fafb; border-radius: 8px; padding: 20px; margin: 20px 0;">
                <h3 style="margin-top: 0;">Submission Details</h3>
                <table style="width: 100%; border-collapse: collapse;">
                    {submission_html}
                </table>
            </div>
            
            <p style="color: #6b7280; font-size: 14px;">
                Submission ID: {submission_id}<br>
                Form ID: {form_id}
            </p>
            
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
            <p style="color: #6b7280; font-size: 14px;">This email was sent from PilotForms</p>
        </body>
        </html>
        """
        
        # Build text version
        submission_text = ""
        for field_name, value in submission_data.items():
            if isinstance(value, list):
                value = ", ".join(str(v) for v in value)
            submission_text += f"{field_name}: {value}\n"
        
        text_content = f"""
        New Form Submission
        
        You have received a new submission for the form: {form_title}
        
        Submission Details:
        {submission_text}
        
        Submission ID: {submission_id}
        Form ID: {form_id}
        """
        
        return await self.send_email(
            recipient_email=recipient_email,
            subject=subject,
            html_content=html_content,
            text_content=text_content,
            smtp_config=smtp_config,
            db=db,
            form_id=form_id,
            submission_id=submission_id
        )

# Global instance
email_service = EmailService()