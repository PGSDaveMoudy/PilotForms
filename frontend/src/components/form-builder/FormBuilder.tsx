import React, { useState, useCallback } from 'react';
import { DndContext, DragEndEvent, DragOverEvent, DragStartEvent } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { FormField, FieldType } from '../../types';
import { FieldPalette } from './FieldPalette';
import { FormCanvas } from './FormCanvas';
import { FieldSettingsPanel } from './FieldSettingsPanel';
import { FormSettings } from './FormSettings';
import { SubmissionTest } from './SubmissionTest';
import { EmbedGenerator } from './EmbedGenerator';
import { generateFieldId, createDefaultField } from '../../utils/form-utils';
import { Settings, Save, Play, Share } from 'lucide-react';
import { Button } from '../ui/Button';

export function FormBuilder() {
  const [fields, setFields] = useState<FormField[]>([]);
  const [selectedFieldId, setSelectedFieldId] = useState<string>();
  const [draggedField, setDraggedField] = useState<any>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showTest, setShowTest] = useState(false);
  const [showEmbed, setShowEmbed] = useState(false);
  const [savedFormId, setSavedFormId] = useState<string | null>(null);
  const [formConfig, setFormConfig] = useState<any>({
    title: 'Untitled Form',
    description: '',
    salesforceConfig: null
  });

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setDraggedField(event.active.data.current);
  }, []);

  const handleDragOver = useCallback((event: DragOverEvent) => {
    // Handle drag over logic if needed
  }, []);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    
    if (!over) {
      setDraggedField(null);
      return;
    }

    // Adding new field from palette
    if (active.id.toString().startsWith('field-') && over.id === 'form-canvas') {
      const fieldType = active.data.current?.type as FieldType;
      if (fieldType) {
        const newField = createDefaultField(fieldType);
        setFields(prev => [...prev, newField]);
        setSelectedFieldId(newField.id);
      }
    }
    
    // Reordering existing fields
    else if (over.id === 'form-canvas' || fields.some(f => f.id === over.id)) {
      const activeIndex = fields.findIndex(f => f.id === active.id);
      const overIndex = fields.findIndex(f => f.id === over.id);
      
      if (activeIndex !== -1 && overIndex !== -1) {
        setFields(prev => arrayMove(prev, activeIndex, overIndex));
      }
    }

    setDraggedField(null);
  }, [fields]);

  const handleFieldUpdate = useCallback((fieldId: string, updates: Partial<FormField>) => {
    setFields(prev => prev.map(field => 
      field.id === fieldId ? { ...field, ...updates } : field
    ));
  }, []);

  const handleFieldDelete = useCallback((fieldId: string) => {
    setFields(prev => prev.filter(field => field.id !== fieldId));
    if (selectedFieldId === fieldId) {
      setSelectedFieldId(undefined);
    }
  }, [selectedFieldId]);

  const handleSaveForm = useCallback(async () => {
    try {
      const formData = {
        title: formConfig.title,
        description: formConfig.description,
        schema: { fields },
        salesforce_config: formConfig.salesforceConfig,
        settings: {},
        is_published: false
      };

      const response = await fetch('/api/v1/forms/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const form = await response.json();
        setSavedFormId(form.id);
        alert('Form saved successfully!');
        console.log('Saved form:', form);
      } else {
        alert('Failed to save form');
      }
    } catch (error) {
      console.error('Error saving form:', error);
      alert('Failed to save form');
    }
  }, [fields, formConfig]);

  const handleSettingsSave = useCallback((config: any) => {
    setFormConfig(config);
    setShowSettings(false);
  }, []);

  const selectedField = selectedFieldId ? fields.find(f => f.id === selectedFieldId) : undefined;

  return (
    <DndContext
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex h-screen bg-gray-50">
        {/* Field Palette */}
        <FieldPalette />
        
        {/* Form Canvas with Header */}
        <div className="flex-1 flex flex-col">
          {/* Form Header */}
          <div className="bg-white border-b border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <input
                  type="text"
                  value={formConfig.title}
                  onChange={(e) => setFormConfig(prev => ({ ...prev, title: e.target.value }))}
                  className="text-xl font-semibold text-gray-900 bg-transparent border-none focus:outline-none focus:ring-2 focus:ring-primary-500 rounded px-2 py-1"
                  placeholder="Form Title"
                />
                <input
                  type="text"
                  value={formConfig.description}
                  onChange={(e) => setFormConfig(prev => ({ ...prev, description: e.target.value }))}
                  className="block text-sm text-gray-500 bg-transparent border-none focus:outline-none focus:ring-2 focus:ring-primary-500 rounded px-2 py-1 mt-1"
                  placeholder="Form description (optional)"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  leftIcon={<Play className="w-4 h-4" />}
                  onClick={() => setShowTest(true)}
                  disabled={fields.length === 0}
                >
                  Test
                </Button>
                <Button
                  variant="outline"
                  leftIcon={<Share className="w-4 h-4" />}
                  onClick={() => setShowEmbed(true)}
                  disabled={!savedFormId}
                >
                  Share
                </Button>
                <Button
                  variant="outline"
                  leftIcon={<Settings className="w-4 h-4" />}
                  onClick={() => setShowSettings(true)}
                >
                  Settings
                </Button>
                <Button
                  leftIcon={<Save className="w-4 h-4" />}
                  onClick={handleSaveForm}
                >
                  Save Form
                </Button>
              </div>
            </div>
          </div>

          {/* Form Canvas */}
          <FormCanvas
            fields={fields}
            onFieldUpdate={handleFieldUpdate}
            onFieldDelete={handleFieldDelete}
            selectedFieldId={selectedFieldId}
            onFieldSelect={setSelectedFieldId}
          />
        </div>
        
        {/* Field Settings Panel */}
        {selectedField && (
          <FieldSettingsPanel
            field={selectedField}
            onUpdate={(updates) => handleFieldUpdate(selectedField.id, updates)}
            onClose={() => setSelectedFieldId(undefined)}
          />
        )}

        {/* Form Settings Modal */}
        {showSettings && (
          <FormSettings
            onClose={() => setShowSettings(false)}
            onSave={handleSettingsSave}
            currentConfig={formConfig}
          />
        )}

        {/* Form Test Modal */}
        {showTest && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">Test Form</h2>
                <button
                  onClick={() => setShowTest(false)}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  ×
                </button>
              </div>
              <div className="p-4 overflow-y-auto max-h-[calc(90vh-80px)]">
                <SubmissionTest fields={fields} formId={savedFormId} />
              </div>
            </div>
          </div>
        )}

        {/* Embed Generator Modal */}
        {showEmbed && savedFormId && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">Share & Embed Form</h2>
                <button
                  onClick={() => setShowEmbed(false)}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  ×
                </button>
              </div>
              <div className="p-4 overflow-y-auto max-h-[calc(90vh-80px)]">
                <EmbedGenerator formId={savedFormId} onClose={() => setShowEmbed(false)} />
              </div>
            </div>
          </div>
        )}
      </div>
    </DndContext>
  );
}