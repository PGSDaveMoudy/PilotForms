import React from 'react';
import { 
  Type, 
  Mail, 
  Hash, 
  Calendar, 
  ChevronDown, 
  Square, 
  FileText, 
  PenTool, 
  Circle, 
  Heading1, 
  Minus,
  AlignLeft
} from 'lucide-react';
import { FieldType } from '../../types';

export interface FieldTypeConfig {
  type: FieldType;
  label: string;
  icon: React.ReactNode;
  category: 'input' | 'choice' | 'content' | 'advanced';
  description: string;
}

export const fieldTypes: FieldTypeConfig[] = [
  // Input Fields
  {
    type: 'text',
    label: 'Text',
    icon: <Type className="w-4 h-4" />,
    category: 'input',
    description: 'Single line text input'
  },
  {
    type: 'textarea',
    label: 'Textarea',
    icon: <AlignLeft className="w-4 h-4" />,
    category: 'input',
    description: 'Multi-line text input'
  },
  {
    type: 'email',
    label: 'Email',
    icon: <Mail className="w-4 h-4" />,
    category: 'input',
    description: 'Email address input with validation'
  },
  {
    type: 'number',
    label: 'Number',
    icon: <Hash className="w-4 h-4" />,
    category: 'input',
    description: 'Numeric input field'
  },
  {
    type: 'date',
    label: 'Date',
    icon: <Calendar className="w-4 h-4" />,
    category: 'input',
    description: 'Date picker'
  },
  
  // Choice Fields
  {
    type: 'picklist',
    label: 'Dropdown',
    icon: <ChevronDown className="w-4 h-4" />,
    category: 'choice',
    description: 'Single select dropdown'
  },
  {
    type: 'radio',
    label: 'Radio Group',
    icon: <Circle className="w-4 h-4" />,
    category: 'choice',
    description: 'Single choice radio buttons'
  },
  {
    type: 'checkbox',
    label: 'Checkbox',
    icon: <Square className="w-4 h-4" />,
    category: 'choice',
    description: 'Single checkbox or checkbox group'
  },
  {
    type: 'multiselect',
    label: 'Multi-Select',
    icon: <Square className="w-4 h-4" />,
    category: 'choice',
    description: 'Multiple choice checkboxes'
  },
  
  // Content Fields
  {
    type: 'heading',
    label: 'Heading',
    icon: <Heading1 className="w-4 h-4" />,
    category: 'content',
    description: 'Section heading'
  },
  {
    type: 'divider',
    label: 'Divider',
    icon: <Minus className="w-4 h-4" />,
    category: 'content',
    description: 'Visual section separator'
  },
  
  // Advanced Fields
  {
    type: 'file',
    label: 'File Upload',
    icon: <FileText className="w-4 h-4" />,
    category: 'advanced',
    description: 'File upload with validation'
  },
  {
    type: 'signature',
    label: 'Signature',
    icon: <PenTool className="w-4 h-4" />,
    category: 'advanced',
    description: 'Digital signature pad'
  }
];

export const fieldCategories = [
  { id: 'input', label: 'Input Fields', color: 'blue' },
  { id: 'choice', label: 'Choice Fields', color: 'green' },
  { id: 'content', label: 'Content', color: 'purple' },
  { id: 'advanced', label: 'Advanced', color: 'orange' }
] as const;

export function getFieldTypeConfig(type: FieldType): FieldTypeConfig | undefined {
  return fieldTypes.find(field => field.type === type);
}

export function getFieldsByCategory(category: string): FieldTypeConfig[] {
  return fieldTypes.filter(field => field.category === category);
}