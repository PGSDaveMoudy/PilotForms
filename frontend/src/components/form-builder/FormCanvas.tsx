import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { FormField } from '../../types';
import { cn } from '../../utils/cn';
import { SortableFormField } from './SortableFormField';
import { Plus } from 'lucide-react';

interface FormCanvasProps {
  fields: FormField[];
  onFieldUpdate: (fieldId: string, updates: Partial<FormField>) => void;
  onFieldDelete: (fieldId: string) => void;
  selectedFieldId?: string;
  onFieldSelect: (fieldId: string) => void;
}

export function FormCanvas({ 
  fields, 
  onFieldUpdate, 
  onFieldDelete, 
  selectedFieldId, 
  onFieldSelect 
}: FormCanvasProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: 'form-canvas',
  });

  return (
    <div className="flex-1 bg-white overflow-y-auto">
      {/* Canvas Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Form Builder</h1>
            <p className="text-sm text-gray-500 mt-1">Design your form by adding and configuring fields</p>
          </div>
          <div className="flex items-center gap-2">
            <button className="btn-secondary px-3 py-1.5">
              Preview
            </button>
            <button className="btn-primary px-3 py-1.5">
              Save Form
            </button>
          </div>
        </div>
      </div>

      {/* Canvas Content */}
      <div className="p-6">
        <div className="max-w-2xl mx-auto">
          <div
            ref={setNodeRef}
            className={cn(
              'min-h-96 border-2 border-dashed rounded-lg transition-colors',
              isOver ? 'border-primary-400 bg-primary-50' : 'border-gray-300',
              fields.length === 0 && 'flex items-center justify-center'
            )}
          >
            {fields.length === 0 ? (
              <div className="text-center py-12">
                <Plus className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Start building your form</h3>
                <p className="text-gray-500 max-w-sm mx-auto">
                  Drag and drop form fields from the left panel to begin creating your form.
                </p>
              </div>
            ) : (
              <div className="p-4 space-y-4">
                <SortableContext 
                  items={fields.map(field => field.id)} 
                  strategy={verticalListSortingStrategy}
                >
                  {fields.map((field) => (
                    <SortableFormField
                      key={field.id}
                      field={field}
                      isSelected={selectedFieldId === field.id}
                      onSelect={() => onFieldSelect(field.id)}
                      onUpdate={(updates) => onFieldUpdate(field.id, updates)}
                      onDelete={() => onFieldDelete(field.id)}
                    />
                  ))}
                </SortableContext>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}