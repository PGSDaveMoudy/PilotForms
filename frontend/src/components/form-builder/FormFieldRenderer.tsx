import React from 'react';
import { FormField, FieldType } from '../../types';
import { Calendar, ChevronDown, Upload } from 'lucide-react';
import { FileUpload } from '../ui/FileUpload';

interface FormFieldRendererProps {
  field: FormField;
  value?: any;
  onChange?: (value: any) => void;
  isPreview?: boolean;
}

export function FormFieldRenderer({ field, value, onChange, isPreview = false }: FormFieldRendererProps) {
  const baseInputClasses = "w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent";
  
  const renderField = () => {
    switch (field.type) {
      case 'text':
        return (
          <input
            type="text"
            placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
            className={baseInputClasses}
            value={value || ''}
            onChange={(e) => onChange?.(e.target.value)}
            disabled={!isPreview}
          />
        );

      case 'textarea':
        return (
          <textarea
            placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
            className={`${baseInputClasses} min-h-24 resize-y`}
            value={value || ''}
            onChange={(e) => onChange?.(e.target.value)}
            disabled={!isPreview}
          />
        );

      case 'email':
        return (
          <input
            type="email"
            placeholder={field.placeholder || "Enter email address"}
            className={baseInputClasses}
            value={value || ''}
            onChange={(e) => onChange?.(e.target.value)}
            disabled={!isPreview}
          />
        );

      case 'number':
        return (
          <input
            type="number"
            placeholder={field.placeholder || "Enter number"}
            className={baseInputClasses}
            value={value || ''}
            onChange={(e) => onChange?.(e.target.value)}
            disabled={!isPreview}
          />
        );

      case 'date':
        return (
          <div className="relative">
            <input
              type="date"
              className={baseInputClasses}
              value={value || ''}
              onChange={(e) => onChange?.(e.target.value)}
              disabled={!isPreview}
            />
            <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
        );

      case 'picklist':
        return (
          <div className="relative">
            <select
              className={`${baseInputClasses} appearance-none`}
              value={value || ''}
              onChange={(e) => onChange?.(e.target.value)}
              disabled={!isPreview}
            >
              <option value="">Select an option</option>
              {field.options?.map((option) => (
                <option key={option.id} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
        );

      case 'radio':
        return (
          <div className="space-y-2">
            {field.options?.map((option) => (
              <label key={option.id} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name={field.id}
                  value={option.value}
                  checked={value === option.value}
                  onChange={(e) => onChange?.(e.target.value)}
                  disabled={!isPreview}
                  className="text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-gray-700">{option.label}</span>
              </label>
            ))}
          </div>
        );

      case 'checkbox':
        if (field.options && field.options.length > 1) {
          // Multiple checkboxes
          return (
            <div className="space-y-2">
              {field.options.map((option) => (
                <label key={option.id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    value={option.value}
                    checked={Array.isArray(value) ? value.includes(option.value) : false}
                    onChange={(e) => {
                      const currentValues = Array.isArray(value) ? value : [];
                      if (e.target.checked) {
                        onChange?.([...currentValues, option.value]);
                      } else {
                        onChange?.(currentValues.filter(v => v !== option.value));
                      }
                    }}
                    disabled={!isPreview}
                    className="text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-700">{option.label}</span>
                </label>
              ))}
            </div>
          );
        } else {
          // Single checkbox
          return (
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={value || false}
                onChange={(e) => onChange?.(e.target.checked)}
                disabled={!isPreview}
                className="text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700">
                {field.options?.[0]?.label || field.label}
              </span>
            </label>
          );
        }

      case 'multiselect':
        return (
          <div className="space-y-2">
            {field.options?.map((option) => (
              <label key={option.id} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  value={option.value}
                  checked={Array.isArray(value) ? value.includes(option.value) : false}
                  onChange={(e) => {
                    const currentValues = Array.isArray(value) ? value : [];
                    if (e.target.checked) {
                      onChange?.([...currentValues, option.value]);
                    } else {
                      onChange?.(currentValues.filter(v => v !== option.value));
                    }
                  }}
                  disabled={!isPreview}
                  className="text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-gray-700">{option.label}</span>
              </label>
            ))}
          </div>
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
                onChange?.(files);
              } else {
                onChange?.(files[0] || null);
              }
            }}
            onError={(error) => {
              console.error('File upload error:', error);
            }}
            fieldId={field.id}
            disabled={!isPreview}
          />
        );

      case 'signature':
        return (
          <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
            <div className="text-center text-gray-500 py-8">
              <div className="w-16 h-16 mx-auto mb-2 bg-gray-200 rounded-lg flex items-center justify-center">
                📝
              </div>
              <p className="text-sm">Click to add signature</p>
            </div>
          </div>
        );

      case 'heading':
        const HeadingTag = field.settings?.level === 'h2' ? 'h2' : 
                          field.settings?.level === 'h3' ? 'h3' : 'h1';
        return (
          <HeadingTag className={`font-bold ${
            field.settings?.level === 'h3' ? 'text-lg' :
            field.settings?.level === 'h2' ? 'text-xl' : 'text-2xl'
          } text-gray-900`}>
            {field.label || 'Heading Text'}
          </HeadingTag>
        );

      case 'divider':
        return <hr className="border-gray-300" />;

      default:
        return (
          <div className="p-4 bg-gray-100 rounded-md text-center text-gray-500">
            Unsupported field type: {field.type}
          </div>
        );
    }
  };

  return (
    <div className="space-y-2">
      {field.type !== 'heading' && field.type !== 'divider' && (
        <label className="block">
          <span className="text-sm font-medium text-gray-700">
            {field.label}
            {field.required && <span className="text-red-500 ml-1">*</span>}
          </span>
        </label>
      )}
      {renderField()}
    </div>
  );
}