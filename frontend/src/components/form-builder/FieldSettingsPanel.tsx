import React, { useState } from 'react';
import { FormField, FieldOption } from '../../types';
import { X, Plus, Trash2, Settings } from 'lucide-react';
import { Button } from '../ui/Button';
import { addOption, updateOption, removeOption } from '../../utils/form-utils';
import { SalesforceMapping } from './SalesforceMapping';

interface FieldSettingsPanelProps {
  field: FormField;
  onUpdate: (updates: Partial<FormField>) => void;
  onClose: () => void;
}

export function FieldSettingsPanel({ field, onUpdate, onClose }: FieldSettingsPanelProps) {
  const [activeTab, setActiveTab] = useState<'general' | 'validation' | 'salesforce'>('general');

  const handleLabelChange = (label: string) => {
    onUpdate({ label });
  };

  const handlePlaceholderChange = (placeholder: string) => {
    onUpdate({ placeholder });
  };

  const handleRequiredChange = (required: boolean) => {
    onUpdate({ required });
  };

  const handleOptionsChange = (options: FieldOption[]) => {
    onUpdate({ options });
  };

  const hasOptions = ['picklist', 'radio', 'checkbox', 'multiselect'].includes(field.type);

  return (
    <div className="w-80 bg-white border-l border-gray-200 h-full overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-gray-500" />
            <h3 className="font-semibold text-gray-900">Field Settings</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded"
          >
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex mt-4 border-b border-gray-200">
          {[
            { id: 'general', label: 'General' },
            { id: 'validation', label: 'Validation' },
            { id: 'salesforce', label: 'Salesforce' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-6">
        {activeTab === 'general' && (
          <>
            {/* Field Label */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Field Label
              </label>
              <input
                type="text"
                value={field.label}
                onChange={(e) => handleLabelChange(e.target.value)}
                className="input"
                placeholder="Enter field label"
              />
            </div>

            {/* Placeholder (for input fields) */}
            {['text', 'textarea', 'email', 'number'].includes(field.type) && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Placeholder Text
                </label>
                <input
                  type="text"
                  value={field.placeholder || ''}
                  onChange={(e) => handlePlaceholderChange(e.target.value)}
                  className="input"
                  placeholder="Enter placeholder text"
                />
              </div>
            )}

            {/* Required Toggle */}
            {field.type !== 'heading' && field.type !== 'divider' && (
              <div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={field.required}
                    onChange={(e) => handleRequiredChange(e.target.checked)}
                    className="text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm font-medium text-gray-700">Required field</span>
                </label>
              </div>
            )}

            {/* Options (for choice fields) */}
            {hasOptions && field.options && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-medium text-gray-700">
                    Options
                  </label>
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Plus className="w-3 h-3" />}
                    onClick={() => handleOptionsChange(addOption(field.options || []))}
                  >
                    Add Option
                  </Button>
                </div>
                
                <div className="space-y-2">
                  {field.options.map((option, index) => (
                    <div key={option.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={option.label}
                        onChange={(e) => 
                          handleOptionsChange(
                            updateOption(field.options!, option.id, { 
                              label: e.target.value,
                              value: e.target.value.toLowerCase().replace(/\s+/g, '_')
                            })
                          )
                        }
                        className="input flex-1"
                        placeholder={`Option ${index + 1}`}
                      />
                      {field.options!.length > 1 && (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleOptionsChange(removeOption(field.options!, option.id))}
                        >
                          <Trash2 className="w-3 h-3 text-red-500" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Heading Level (for heading fields) */}
            {field.type === 'heading' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Heading Level
                </label>
                <select
                  value={field.settings?.level || 'h2'}
                  onChange={(e) => onUpdate({ 
                    settings: { ...field.settings, level: e.target.value }
                  })}
                  className="input"
                >
                  <option value="h1">H1 - Largest</option>
                  <option value="h2">H2 - Large</option>
                  <option value="h3">H3 - Medium</option>
                </select>
              </div>
            )}

            {/* File Settings */}
            {field.type === 'file' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Maximum File Size (MB)
                  </label>
                  <input
                    type="number"
                    value={field.settings?.maxSize || 10}
                    onChange={(e) => onUpdate({ 
                      settings: { ...field.settings, maxSize: parseInt(e.target.value) }
                    })}
                    className="input"
                    min="1"
                    max="100"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Allowed File Types
                  </label>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    {['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'txt'].map((type) => (
                      <label key={type} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={field.settings?.allowedTypes?.includes(type) || false}
                          onChange={(e) => {
                            const current = field.settings?.allowedTypes || [];
                            const updated = e.target.checked
                              ? [...current, type]
                              : current.filter(t => t !== type);
                            onUpdate({ 
                              settings: { ...field.settings, allowedTypes: updated }
                            });
                          }}
                          className="text-primary-600 focus:ring-primary-500"
                        />
                        <span className="uppercase">{type}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </>
            )}
          </>
        )}

        {activeTab === 'validation' && (
          <div className="space-y-4">
            <p className="text-sm text-gray-500">
              Validation rules will be implemented in the next milestone.
            </p>
          </div>
        )}

        {activeTab === 'salesforce' && (
          <div className="space-y-4">
            {/* Skip Salesforce mapping for non-input fields */}
            {['heading', 'divider'].includes(field.type) ? (
              <p className="text-sm text-gray-500">
                Salesforce mapping is not available for {field.type} fields.
              </p>
            ) : (
              <SalesforceMapping
                field={field}
                onUpdate={(mapping) => onUpdate({ salesforceMapping: mapping })}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}