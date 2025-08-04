import logging
from typing import Dict, Any, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from ..models.form import Form, FormSubmission
from ..models.salesforce import SalesforceConnection
from ..services.salesforce import salesforce_service
from ..services.email import email_service

logger = logging.getLogger(__name__)

class FormSubmissionService:
    """Service for processing form submissions"""
    
    async def process_submission(
        self,
        submission: FormSubmission,
        db: AsyncSession
    ) -> bool:
        """Process a form submission including Salesforce sync"""
        try:
            # Get the form with its configuration
            result = await db.execute(
                select(Form).where(Form.id == submission.form_id)
            )
            form = result.scalar_one_or_none()
            
            if not form:
                logger.error(f"Form not found for submission {submission.id}")
                await self._update_submission_status(
                    submission, "failed", "Form not found", db
                )
                return False
            
            # If no Salesforce config, just mark as success
            if not form.salesforce_config:
                await self._update_submission_status(
                    submission, "success", None, db
                )
                return True
            
            # Process Salesforce sync
            salesforce_success = await self._sync_to_salesforce(submission, form, db)
            
            # Send email notifications regardless of Salesforce sync result
            email_success = await self._send_email_notifications(submission, form, db)
            
            # Consider overall success - if either fails, submission failed
            overall_success = salesforce_success and email_success
            
            if overall_success:
                await self._update_submission_status(
                    submission, "success", None, db
                )
            else:
                # Error message should already be set by the failed operation
                pass
            
            return overall_success
            
        except Exception as e:
            logger.error(f"Failed to process submission {submission.id}: {e}")
            await self._update_submission_status(
                submission, "failed", str(e), db
            )
            return False
    
    async def _sync_to_salesforce(
        self,
        submission: FormSubmission,
        form: Form,
        db: AsyncSession
    ) -> bool:
        """Sync form submission data to Salesforce"""
        try:
            salesforce_config = form.salesforce_config
            connection_id = salesforce_config.get('connectionId')
            
            if not connection_id:
                logger.error(f"No Salesforce connection ID in form {form.id}")
                await self._update_submission_status(
                    submission, "failed", "No Salesforce connection configured", db
                )
                return False
            
            # Get Salesforce connection
            result = await db.execute(
                select(SalesforceConnection).where(
                    SalesforceConnection.id == connection_id,
                    SalesforceConnection.user_id == form.user_id,
                    SalesforceConnection.is_active == True
                )
            )
            connection = result.scalar_one_or_none()
            
            if not connection:
                logger.error(f"Salesforce connection {connection_id} not found or inactive")
                await self._update_submission_status(
                    submission, "failed", "Salesforce connection not found or inactive", db
                )
                return False
            
            # Decrypt tokens
            access_token = salesforce_service.decrypt_token(connection.access_token)
            
            # Process object mappings from form schema
            form_fields = form.schema.get('fields', [])
            submission_success = True
            salesforce_records = []
            
            # Group fields by Salesforce object type
            object_mappings = {}
            for field in form_fields:
                mapping = field.get('salesforceMapping')
                if mapping and mapping.get('objectType') and mapping.get('fieldName'):
                    obj_type = mapping['objectType']
                    if obj_type not in object_mappings:
                        object_mappings[obj_type] = {
                            'action': mapping.get('action', 'insert'),
                            'externalIdField': mapping.get('externalIdField'),
                            'fields': {}
                        }
                    
                    # Map form field value to Salesforce field
                    field_id = field.get('id')
                    sf_field_name = mapping['fieldName']
                    
                    if field_id in submission.data:
                        object_mappings[obj_type]['fields'][sf_field_name] = submission.data[field_id]
            
            # Create/update records for each object type
            for obj_type, mapping_config in object_mappings.items():
                if not mapping_config['fields']:
                    continue  # Skip if no mapped fields have values
                
                try:
                    record_data = mapping_config['fields']
                    action = mapping_config['action']
                    
                    if action == 'insert':
                        record_id = await salesforce_service.create_record(
                            access_token,
                            connection.instance_url,
                            obj_type,
                            record_data
                        )
                        salesforce_records.append(f"{obj_type}:{record_id}")
                        logger.info(f"Created {obj_type} record {record_id}")
                    
                    elif action == 'upsert':
                        external_id_field = mapping_config.get('externalIdField')
                        if not external_id_field or external_id_field not in record_data:
                            logger.error(f"External ID field {external_id_field} not found for upsert")
                            continue
                        
                        external_id_value = record_data.pop(external_id_field)
                        result = await salesforce_service.upsert_record(
                            access_token,
                            connection.instance_url,
                            obj_type,
                            external_id_field,
                            str(external_id_value),
                            record_data
                        )
                        
                        salesforce_records.append(f"{obj_type}:{result['id']}")
                        action_taken = "created" if result['created'] else "updated"
                        logger.info(f"Upserted {obj_type} record {result['id']} ({action_taken})")
                    
                    # TODO: Implement 'update' action if needed
                    
                except Exception as obj_error:
                    logger.error(f"Failed to sync {obj_type}: {obj_error}")
                    submission_success = False
                    await self._update_submission_status(
                        submission, "failed", f"Failed to sync to {obj_type}: {str(obj_error)}", db
                    )
                    return False
            
            # Update submission with Salesforce record IDs
            if salesforce_records:
                submission.salesforce_id = ';'.join(salesforce_records)
            
            return submission_success
            
        except Exception as e:
            logger.error(f"Salesforce sync failed for submission {submission.id}: {e}")
            
            # Try to refresh token and retry once
            try:
                refresh_token = salesforce_service.decrypt_token(connection.refresh_token)
                token_data = await salesforce_service.refresh_access_token(
                    refresh_token, connection.instance_url
                )
                
                # Update stored token
                connection.access_token = salesforce_service.encrypt_token(token_data['access_token'])
                await db.commit()
                
                logger.info(f"Refreshed Salesforce token for connection {connection.id}")
                # Could retry the sync here, but for simplicity, we'll just fail this submission
                # and let the user resubmit
                
            except Exception as refresh_error:
                logger.error(f"Failed to refresh Salesforce token: {refresh_error}")
            
            await self._update_submission_status(
                submission, "failed", f"Salesforce sync failed: {str(e)}", db
            )
            return False
    
    async def _send_email_notifications(
        self,
        submission: FormSubmission,
        form: Form,
        db: AsyncSession
    ) -> bool:
        """Send email notifications for form submission"""
        try:
            email_config = form.email_config
            
            if not email_config:
                # No email config, skip but don't fail
                return True
            
            notification_emails = email_config.get('notificationEmails', [])
            
            if not notification_emails:
                # No notification emails configured, skip but don't fail
                return True
            
            # Prepare SMTP config if custom SMTP is configured
            smtp_config = None
            if email_config.get('useCustomSMTP') and email_config.get('smtpConfig'):
                smtp_config = email_config['smtpConfig']
            
            # Send notification to each configured email
            all_success = True
            for email in notification_emails:
                try:
                    success = await email_service.send_form_notification(
                        recipient_email=email,
                        form_title=form.title,
                        submission_data=submission.data,
                        form_id=str(form.id),
                        submission_id=str(submission.id),
                        db=db,
                        smtp_config=smtp_config
                    )
                    if not success:
                        all_success = False
                        logger.error(f"Failed to send notification to {email}")
                except Exception as e:
                    all_success = False
                    logger.error(f"Error sending notification to {email}: {e}")
            
            if not all_success:
                await self._update_submission_status(
                    submission, "failed", "Failed to send email notifications", db
                )
            
            return all_success
            
        except Exception as e:
            logger.error(f"Email notification failed for submission {submission.id}: {e}")
            await self._update_submission_status(
                submission, "failed", f"Email notification failed: {str(e)}", db
            )
            return False
    
    async def _update_submission_status(
        self,
        submission: FormSubmission,
        status: str,
        error_message: Optional[str],
        db: AsyncSession
    ):
        """Update submission status and error message"""
        submission.status = status
        submission.error_message = error_message
        await db.commit()

# Global instance
form_submission_service = FormSubmissionService()