import React, { useState } from 'react';
import { Mail, Plus, Trash2 } from 'lucide-react';
import { Button } from '../ui/Button';

interface EmailConfigProps {
  config: any;
  onUpdate: (config: any) => void;
}

export function EmailConfig({ config, onUpdate }: EmailConfigProps) {
  const [emailConfig, setEmailConfig] = useState(config?.emailConfig || {
    useCustomSMTP: false,
    smtpConfig: {
      host: '',
      port: 587,
      username: '',
      password: '',
      useTLS: true
    },
    notificationEmails: [],
    confirmationEmail: {
      enabled: false,
      subject: 'Thank you for your submission',
      template: 'Thank you for submitting the form. We have received your information.'
    }
  });

  const handleSMTPToggle = (useCustomSMTP: boolean) => {
    const updated = {
      ...emailConfig,
      useCustomSMTP
    };
    setEmailConfig(updated);
    onUpdate({ ...config, emailConfig: updated });
  };

  const handleSMTPConfigChange = (field: string, value: any) => {
    const updated = {
      ...emailConfig,
      smtpConfig: {
        ...emailConfig.smtpConfig,
        [field]: value
      }
    };
    setEmailConfig(updated);
    onUpdate({ ...config, emailConfig: updated });
  };

  const addNotificationEmail = () => {
    const email = prompt('Enter notification email address:');
    if (email && email.includes('@')) {
      const updated = {
        ...emailConfig,
        notificationEmails: [...emailConfig.notificationEmails, email]
      };
      setEmailConfig(updated);
      onUpdate({ ...config, emailConfig: updated });
    }
  };

  const removeNotificationEmail = (index: number) => {
    const updated = {
      ...emailConfig,
      notificationEmails: emailConfig.notificationEmails.filter((_, i) => i !== index)
    };
    setEmailConfig(updated);
    onUpdate({ ...config, emailConfig: updated });
  };

  const handleConfirmationEmailToggle = (enabled: boolean) => {
    const updated = {
      ...emailConfig,
      confirmationEmail: {
        ...emailConfig.confirmationEmail,
        enabled
      }
    };
    setEmailConfig(updated);
    onUpdate({ ...config, emailConfig: updated });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <Mail className="w-5 h-5 text-gray-500" />
        <h3 className="font-semibold text-gray-900">Email Configuration</h3>
      </div>

      {/* Notification Emails */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Notification Recipients
        </label>
        <p className="text-xs text-gray-500 mb-3">
          Email addresses that will receive notifications when forms are submitted
        </p>
        
        <div className="space-y-2 mb-3">
          {emailConfig.notificationEmails.map((email: string, index: number) => (
            <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
              <span className="flex-1 text-sm">{email}</span>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => removeNotificationEmail(index)}
              >
                <Trash2 className="w-3 h-3 text-red-500" />
              </Button>
            </div>
          ))}
        </div>

        <Button
          variant="outline"
          size="sm"
          leftIcon={<Plus className="w-3 h-3" />}
          onClick={addNotificationEmail}
        >
          Add Email
        </Button>
      </div>

      {/* Custom SMTP Toggle */}
      <div>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={emailConfig.useCustomSMTP}
            onChange={(e) => handleSMTPToggle(e.target.checked)}
            className="text-primary-600 focus:ring-primary-500"
          />
          <span className="text-sm font-medium text-gray-700">Use custom SMTP server</span>
        </label>
        <p className="text-xs text-gray-500 mt-1">
          By default, we'll use the system SMTP server. Enable this to use your own.
        </p>
      </div>

      {/* Custom SMTP Configuration */}
      {emailConfig.useCustomSMTP && (
        <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                SMTP Host
              </label>
              <input
                type="text"
                value={emailConfig.smtpConfig.host}
                onChange={(e) => handleSMTPConfigChange('host', e.target.value)}
                className="input"
                placeholder="smtp.example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Port
              </label>
              <input
                type="number"
                value={emailConfig.smtpConfig.port}
                onChange={(e) => handleSMTPConfigChange('port', parseInt(e.target.value))}
                className="input"
                placeholder="587"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Username
            </label>
            <input
              type="text"
              value={emailConfig.smtpConfig.username}
              onChange={(e) => handleSMTPConfigChange('username', e.target.value)}
              className="input"
              placeholder="your-email@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              value={emailConfig.smtpConfig.password}
              onChange={(e) => handleSMTPConfigChange('password', e.target.value)}
              className="input"
              placeholder="Your SMTP password"
            />
          </div>

          <div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={emailConfig.smtpConfig.useTLS}
                onChange={(e) => handleSMTPConfigChange('useTLS', e.target.checked)}
                className="text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm font-medium text-gray-700">Use TLS encryption</span>
            </label>
          </div>
        </div>
      )}

      {/* Confirmation Email */}
      <div>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={emailConfig.confirmationEmail.enabled}
            onChange={(e) => handleConfirmationEmailToggle(e.target.checked)}
            className="text-primary-600 focus:ring-primary-500"
          />
          <span className="text-sm font-medium text-gray-700">Send confirmation email to submitter</span>
        </label>
        <p className="text-xs text-gray-500 mt-1">
          Send an automatic confirmation email to the person who submits the form
        </p>

        {emailConfig.confirmationEmail.enabled && (
          <div className="mt-4 space-y-3 p-4 bg-gray-50 rounded-lg">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Subject
              </label>
              <input
                type="text"
                value={emailConfig.confirmationEmail.subject}
                onChange={(e) => {
                  const updated = {
                    ...emailConfig,
                    confirmationEmail: {
                      ...emailConfig.confirmationEmail,
                      subject: e.target.value
                    }
                  };
                  setEmailConfig(updated);
                  onUpdate({ ...config, emailConfig: updated });
                }}
                className="input"
                placeholder="Email subject"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Message
              </label>
              <textarea
                value={emailConfig.confirmationEmail.template}
                onChange={(e) => {
                  const updated = {
                    ...emailConfig,
                    confirmationEmail: {
                      ...emailConfig.confirmationEmail,
                      template: e.target.value
                    }
                  };
                  setEmailConfig(updated);
                  onUpdate({ ...config, emailConfig: updated });
                }}
                className="input"
                rows={4}
                placeholder="Confirmation email message"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}