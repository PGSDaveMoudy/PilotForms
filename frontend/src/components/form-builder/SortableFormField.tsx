import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { FormField } from '../../types';
import { FormFieldRenderer } from './FormFieldRenderer';
import { GripVertical, Settings, Trash2 } from 'lucide-react';
import { cn } from '../../utils/cn';

interface SortableFormFieldProps {
  field: FormField;
  isSelected: boolean;
  onSelect: () => void;
  onUpdate: (updates: Partial<FormField>) => void;
  onDelete: () => void;
}

export function SortableFormField({ 
  field, 
  isSelected, 
  onSelect, 
  onUpdate, 
  onDelete 
}: SortableFormFieldProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: field.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'relative group border rounded-lg bg-white transition-all',
        isSelected 
          ? 'border-primary-500 ring-2 ring-primary-200' 
          : 'border-gray-200 hover:border-gray-300',
        isDragging && 'opacity-50'
      )}
      onClick={onSelect}
    >
      {/* Field Controls */}
      <div className={cn(
        'absolute -left-8 top-1/2 -translate-y-1/2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity',
        isSelected && 'opacity-100'
      )}>
        <button
          {...attributes}
          {...listeners}
          className="p-1 bg-white border border-gray-200 rounded shadow-sm hover:bg-gray-50 cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="w-3 h-3 text-gray-400" />
        </button>
      </div>

      <div className={cn(
        'absolute -right-8 top-1/2 -translate-y-1/2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity',
        isSelected && 'opacity-100'
      )}>
        <button
          onClick={(e) => {
            e.stopPropagation();
            // TODO: Open field settings panel
          }}
          className="p-1 bg-white border border-gray-200 rounded shadow-sm hover:bg-gray-50"
        >
          <Settings className="w-3 h-3 text-gray-400" />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="p-1 bg-white border border-gray-200 rounded shadow-sm hover:bg-red-50 hover:border-red-200"
        >
          <Trash2 className="w-3 h-3 text-red-400" />
        </button>
      </div>

      {/* Field Content */}
      <div className="p-4">
        <FormFieldRenderer field={field} />
        
        {/* Field Info */}
        {isSelected && (
          <div className="mt-3 pt-3 border-t border-gray-100">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>Field ID: {field.id}</span>
              <span>Type: {field.type}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}