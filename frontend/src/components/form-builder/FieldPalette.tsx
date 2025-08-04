import React, { useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { fieldCategories, getFieldsByCategory, FieldTypeConfig } from './FieldTypes';
import { cn } from '../../utils/cn';

interface DraggableFieldProps {
  field: FieldTypeConfig;
}

function DraggableField({ field }: DraggableFieldProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging,
  } = useDraggable({
    id: `field-${field.type}`,
    data: {
      type: field.type,
      fieldConfig: field,
    },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        'flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-lg cursor-grab hover:border-primary-300 hover:shadow-sm transition-all',
        isDragging && 'opacity-50 cursor-grabbing'
      )}
    >
      <div className="text-gray-400">{field.icon}</div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-gray-900">{field.label}</div>
        <div className="text-xs text-gray-500 truncate">{field.description}</div>
      </div>
    </div>
  );
}

interface FieldCategoryProps {
  category: typeof fieldCategories[number];
  isExpanded: boolean;
  onToggle: () => void;
}

function FieldCategory({ category, isExpanded, onToggle }: FieldCategoryProps) {
  const fields = getFieldsByCategory(category.id);
  
  const categoryColors = {
    blue: 'text-blue-600 bg-blue-50',
    green: 'text-green-600 bg-green-50',
    purple: 'text-purple-600 bg-purple-50',
    orange: 'text-orange-600 bg-orange-50',
  };

  return (
    <div className="space-y-2">
      <button
        onClick={onToggle}
        className="flex items-center justify-between w-full p-2 text-left hover:bg-gray-50 rounded-md transition-colors"
      >
        <div className="flex items-center gap-2">
          <div className={cn('w-2 h-2 rounded-full', categoryColors[category.color])} />
          <span className="text-sm font-medium text-gray-700">{category.label}</span>
          <span className="text-xs text-gray-400">({fields.length})</span>
        </div>
        {isExpanded ? (
          <ChevronDown className="w-4 h-4 text-gray-400" />
        ) : (
          <ChevronRight className="w-4 h-4 text-gray-400" />
        )}
      </button>
      
      {isExpanded && (
        <div className="space-y-2 pl-4">
          {fields.map((field) => (
            <DraggableField key={field.type} field={field} />
          ))}
        </div>
      )}
    </div>
  );
}

export function FieldPalette() {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set(['input']) // Start with input fields expanded
  );

  const toggleCategory = (categoryId: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  };

  return (
    <div className="w-64 bg-gray-50 border-r border-gray-200 h-full overflow-y-auto">
      <div className="p-4 border-b border-gray-200 bg-white">
        <h2 className="text-lg font-semibold text-gray-900">Form Fields</h2>
        <p className="text-sm text-gray-500 mt-1">Drag fields to add them to your form</p>
      </div>
      
      <div className="p-4 space-y-4">
        {fieldCategories.map((category) => (
          <FieldCategory
            key={category.id}
            category={category}
            isExpanded={expandedCategories.has(category.id)}
            onToggle={() => toggleCategory(category.id)}
          />
        ))}
      </div>
    </div>
  );
}