import React, { useState, useEffect } from 'react';
import { Send, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import { FileUpload } from '../ui/FileUpload';

interface FormField {
  id: string;
  type: string;
  label: string;
  placeholder?: string;
  required: boolean;
  options?: Array<{ id: string; label: string; value: string }>;
  settings?: Record<string, any>;
}

interface PublicFormData {
  id: string;
  title: string;
  description?: string;
  schema: {
    fields: FormField[];
  };
  settings: Record<string, any>;
}

interface PublicFormProps {
  formId: string;
  theme?: 'light' | 'dark';
  onSubmit?: (success: boolean) => void;
}

export function PublicForm({ formId, theme = 'light', onSubmit }: PublicFormProps) {
  const [form, setForm] = useState<PublicFormData | null>(null);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadForm();
  }, [formId]);

  const loadForm = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/v1/public/forms/${formId}`);
      
      if (response.ok) {
        const data = await response.json();
        setForm(data);
      } else {
        setError('Form not found or no longer available');
      }
    } catch (err) {
      setError('Failed to load form');
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = (fieldId: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [fieldId]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/v1/public/forms/${formId}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        setSubmitted(true);
        onSubmit?.(true);
      } else {
        const errorData = await response.json();
        setError(errorData.detail || 'Submission failed');
        onSubmit?.(false);
      }
    } catch (err) {
      setError('Network error occurred');
      onSubmit?.(false);
    } finally {
      setSubmitting(false);
    }
  };

  const renderField = (field: FormField) => {
    const value = formData[field.id] || '';
    const baseClasses = `w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
      theme === 'dark' ? 'bg-gray-800 text-white border-gray-600' : 'bg-white text-gray-900'
    }`;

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
            className={baseClasses}
          />
        );

      case 'textarea':
        return (
          <textarea
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            placeholder={field.placeholder}
            required={field.required}
            className={`${baseClasses} resize-vertical`}
            rows={4}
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
            className={baseClasses}
          />
        );

      case 'date':
        return (
          <input
            type="date"
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            required={field.required}
            className={baseClasses}
          />
        );

      case 'picklist':
        return (
          <select
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            required={field.required}
            className={baseClasses}
          >
            <option value="">Select an option</option>
            {field.options?.map((option) => (
              <option key={option.id} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );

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
                <span className={theme === 'dark' ? 'text-white' : 'text-gray-700'}>
                  {option.label}
                </span>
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
                <span className={theme === 'dark' ? 'text-white' : 'text-gray-700'}>
                  {option.label}
                </span>
              </label>
            ))}
          </div>
        );

      case 'heading':
        const level = field.settings?.level || 'h2';
        const HeadingTag = level as keyof JSX.IntrinsicElements;
        const headingClasses = `font-bold ${
          level === 'h1' ? 'text-2xl' : level === 'h2' ? 'text-xl' : 'text-lg'
        } ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`;
        
        return (
          <HeadingTag className={headingClasses}>
            {field.label}
          </HeadingTag>
        );

      case 'file':
        return (
          <FileUpload
            multiple={field.settings?.allowMultiple || false}
            maxSize={field.settings?.maxSize || 10}
            maxFiles={field.settings?.maxFiles || 1}
            accept={field.settings?.allowedTypes ? 
              field.settings.allowedTypes.map((type: string) => `.${type}`).join(',') : 
              '.pdf,.doc,.docx,.jpg,.jpeg,.png,.txt'
            }
            onUpload={(files) => {
              if (field.settings?.allowMultiple) {
                handleFieldChange(field.id, files);
              } else {
                handleFieldChange(field.id, files[0] || null);
              }
            }}
            onError={(error) => {
              console.error('File upload error:', error);
              setError(error);
            }}
            formId={form?.id}
            fieldId={field.id}
            className={theme === 'dark' ? 'text-white' : ''}
          />
        );

      case 'divider':
        return (
          <hr className={theme === 'dark' ? 'border-gray-600' : 'border-gray-200'} />
        );

      default:
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            placeholder={field.placeholder}
            required={field.required}
            className={baseClasses}
          />
        );
    }
  };

  if (loading) {
    return (
      <div className={`max-w-2xl mx-auto p-6 ${theme === 'dark' ? 'bg-gray-900' : 'bg-white'} rounded-lg`}>
        <div className="animate-pulse space-y-4">
          <div className={`h-8 ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'} rounded w-3/4`}></div>
          <div className={`h-4 ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'} rounded w-1/2`}></div>
          {[...Array(3)].map((_, i) => (
            <div key={i} className="space-y-2">
              <div className={`h-4 ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'} rounded w-1/4`}></div>
              <div className={`h-10 ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'} rounded`}></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !form) {
    return (
      <div className={`max-w-2xl mx-auto p-6 ${theme === 'dark' ? 'bg-gray-900' : 'bg-white'} rounded-lg`}>
        <div className="text-center">
          <AlertCircle className={`w-12 h-12 mx-auto mb-3 ${theme === 'dark' ? 'text-red-400' : 'text-red-500'}`} />
          <p className={theme === 'dark' ? 'text-red-400' : 'text-red-700'}>
            {error || 'Form not available'}
          </p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className={`max-w-2xl mx-auto p-6 ${theme === 'dark' ? 'bg-gray-900' : 'bg-white'} rounded-lg`}>
        <div className="text-center">
          <CheckCircle className={`w-16 h-16 mx-auto mb-4 ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`} />
          <h2 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            Thank you!
          </h2>
          <p className={theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>
            Your form has been submitted successfully.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`max-w-2xl mx-auto p-6 ${theme === 'dark' ? 'bg-gray-900' : 'bg-white'} rounded-lg shadow-lg`}>
      <div className="mb-6">
        <h1 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
          {form.title}
        </h1>
        {form.description && (
          <p className={theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>
            {form.description}
          </p>
        )}
      </div>

      {error && (
        <div className={`mb-4 p-3 border rounded-md ${
          theme === 'dark' 
            ? 'bg-red-900 border-red-700 text-red-300' 
            : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {form.schema.fields.map((field) => (
          <div key={field.id}>
            {field.type !== 'heading' && field.type !== 'divider' && (
              <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                {field.label}
                {field.required && <span className="text-red-500 ml-1">*</span>}
              </label>
            )}
            {renderField(field)}
          </div>
        ))}

        <div className="pt-4">
          <Button
            type="submit"
            disabled={submitting}
            leftIcon={<Send className="w-4 h-4" />}
            className="w-full"
          >
            {submitting ? 'Submitting...' : 'Submit Form'}
          </Button>
        </div>
      </form>
    </div>
  );
}