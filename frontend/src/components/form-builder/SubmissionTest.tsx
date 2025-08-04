import React, { useState } from 'react';
import { FormField } from '../../types';
import { Button } from '../ui/Button';
import { Send } from 'lucide-react';

interface SubmissionTestProps {
  fields: FormField[];
  formId?: string;
}

export function SubmissionTest({ fields, formId }: SubmissionTestProps) {
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFieldChange = (fieldId: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [fieldId]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formId) {
      setError('Form must be saved before testing submissions');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/v1/forms/${formId}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          data: formData,
          ip_address: '127.0.0.1',
          user_agent: navigator.userAgent
        })
      });

      if (response.ok) {
        const submission = await response.json();
        setSubmitted(true);
        console.log('Submission successful:', submission);
      } else {
        const errorData = await response.json();
        setError(errorData.detail || 'Submission failed');
      }
    } catch (err) {
      setError('Network error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  const renderField = (field: FormField) => {
    const value = formData[field.id] || '';

    switch (field.type) {
      case 'text':
      case 'email':
        return (
          <input
            type={field.type}
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            placeholder={field.placeholder}
            required={field.required}
            className="input"
          />
        );

      case 'textarea':
        return (
          <textarea
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            placeholder={field.placeholder}
            required={field.required}
            className="input"
            rows={3}
          />
        );

      case 'number':
        return (
          <input
            type="number"
            value={value}
            onChange={(e) => handleFieldChange(field.id, Number(e.target.value))}
            placeholder={field.placeholder}
            required={field.required}
            className="input"
          />
        );

      case 'date':
        return (
          <input
            type="date"
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            required={field.required}
            className="input"
          />
        );

      case 'picklist':
      case 'radio':
        return (
          <div className="space-y-2">
            {field.options?.map((option) => (
              <label key={option.id} className="flex items-center gap-2">
                <input
                  type="radio"
                  name={field.id}
                  value={option.value}
                  checked={value === option.value}
                  onChange={(e) => handleFieldChange(field.id, e.target.value)}
                  required={field.required}
                  className="text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-gray-700">{option.label}</span>
              </label>
            ))}
          </div>
        );

      case 'checkbox':
        return (
          <div className="space-y-2">
            {field.options?.map((option) => (
              <label key={option.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  value={option.value}
                  checked={Array.isArray(value) && value.includes(option.value)}
                  onChange={(e) => {
                    const currentValues = Array.isArray(value) ? value : [];
                    if (e.target.checked) {
                      handleFieldChange(field.id, [...currentValues, option.value]);
                    } else {
                      handleFieldChange(field.id, currentValues.filter(v => v !== option.value));
                    }
                  }}
                  className="text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-gray-700">{option.label}</span>
              </label>
            ))}
          </div>
        );

      case 'heading':
        const level = field.settings?.level || 'h2';
        const HeadingTag = level as keyof JSX.IntrinsicElements;
        return (
          <HeadingTag className={`font-bold ${
            level === 'h1' ? 'text-2xl' : level === 'h2' ? 'text-xl' : 'text-lg'
          } text-gray-900`}>
            {field.label}
          </HeadingTag>
        );

      case 'divider':
        return <hr className="border-gray-200" />;

      default:
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            placeholder={field.placeholder}
            required={field.required}
            className="input"
          />
        );
    }
  };

  if (submitted) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
        <div className="text-green-600 text-lg font-semibold mb-2">
          Form submitted successfully!
        </div>
        <p className="text-green-700 text-sm mb-4">
          Your submission has been processed and synced to Salesforce if configured.
        </p>
        <Button
          onClick={() => {
            setSubmitted(false);
            setFormData({});
          }}
          variant="outline"
        >
          Submit Another
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Test Form Submission</h3>
        <p className="text-sm text-gray-500">
          Fill out the form below to test the submission and Salesforce integration.
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <span className="text-sm text-red-700">{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {fields.map((field) => (
          <div key={field.id}>
            {field.type !== 'heading' && field.type !== 'divider' && (
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {field.label}
                {field.required && <span className="text-red-500 ml-1">*</span>}
              </label>
            )}
            {renderField(field)}
            {field.salesforceMapping && (
              <p className="text-xs text-blue-600 mt-1">
                → Maps to {field.salesforceMapping.objectType}.{field.salesforceMapping.fieldName}
              </p>
            )}
          </div>
        ))}

        <div className="pt-4 border-t border-gray-200">
          <Button
            type="submit"
            disabled={submitting || fields.length === 0}
            leftIcon={<Send className="w-4 h-4" />}
          >
            {submitting ? 'Submitting...' : 'Submit Form'}
          </Button>
        </div>
      </form>
    </div>
  );
}