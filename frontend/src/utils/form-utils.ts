import { FormField, FieldType, FieldOption } from '../types';

export function generateFieldId(): string {
  return `field_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export function generateOptionId(): string {
  return `option_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export function createDefaultField(type: FieldType): FormField {
  const id = generateFieldId();
  
  const baseField: FormField = {
    id,
    type,
    label: getDefaultLabel(type),
    required: false,
    validation: [],
    conditionalLogic: [],
    settings: {},
  };

  // Add default options for choice fields
  if (['picklist', 'radio', 'checkbox', 'multiselect'].includes(type)) {
    baseField.options = [
      { id: generateOptionId(), label: 'Option 1', value: 'option1' },
      { id: generateOptionId(), label: 'Option 2', value: 'option2' },
      { id: generateOptionId(), label: 'Option 3', value: 'option3' },
    ];
  }

  // Add default settings for specific field types
  switch (type) {
    case 'heading':
      baseField.settings = { level: 'h2' };
      break;
    case 'file':
      baseField.settings = { 
        maxSize: 10, // MB
        allowedTypes: ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png'] 
      };
      break;
    case 'textarea':
      baseField.settings = { rows: 4 };
      break;
  }

  return baseField;
}

export function getDefaultLabel(type: FieldType): string {
  const labels: Record<FieldType, string> = {
    text: 'Text Field',
    textarea: 'Text Area',
    email: 'Email Address',
    number: 'Number',
    date: 'Date',
    picklist: 'Dropdown',
    radio: 'Radio Group',
    checkbox: 'Checkbox',
    multiselect: 'Multi-Select',
    file: 'File Upload',
    signature: 'Signature',
    heading: 'Section Heading',
    divider: 'Divider',
  };
  
  return labels[type] || 'Field';
}

export function getDefaultPlaceholder(type: FieldType): string {
  const placeholders: Record<FieldType, string> = {
    text: 'Enter text here...',
    textarea: 'Enter your message...',
    email: 'Enter email address',
    number: 'Enter number',
    date: 'Select date',
    picklist: 'Select an option',
    radio: '',
    checkbox: '',
    multiselect: '',
    file: '',
    signature: '',
    heading: '',
    divider: '',
  };
  
  return placeholders[type] || '';
}

export function addOption(options: FieldOption[]): FieldOption[] {
  const newOption: FieldOption = {
    id: generateOptionId(),
    label: `Option ${options.length + 1}`,
    value: `option${options.length + 1}`,
  };
  
  return [...options, newOption];
}

export function updateOption(options: FieldOption[], optionId: string, updates: Partial<FieldOption>): FieldOption[] {
  return options.map(option => 
    option.id === optionId ? { ...option, ...updates } : option
  );
}

export function removeOption(options: FieldOption[], optionId: string): FieldOption[] {
  return options.filter(option => option.id !== optionId);
}

export function validateField(field: FormField, value: any): string[] {
  const errors: string[] = [];
  
  // Required validation
  if (field.required && (!value || (Array.isArray(value) && value.length === 0))) {
    errors.push(`${field.label} is required`);
  }
  
  if (!value) return errors;
  
  // Type-specific validations
  switch (field.type) {
    case 'email':
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) {
        errors.push('Please enter a valid email address');
      }
      break;
      
    case 'number':
      if (isNaN(value)) {
        errors.push('Please enter a valid number');
      }
      break;
  }
  
  // Custom validation rules
  field.validation?.forEach(rule => {
    switch (rule.type) {
      case 'minLength':
        if (typeof value === 'string' && value.length < (rule.value as number)) {
          errors.push(rule.message);
        }
        break;
        
      case 'maxLength':
        if (typeof value === 'string' && value.length > (rule.value as number)) {
          errors.push(rule.message);
        }
        break;
        
      case 'pattern':
        if (typeof value === 'string' && !new RegExp(rule.value as string).test(value)) {
          errors.push(rule.message);
        }
        break;
        
      case 'min':
        if (typeof value === 'number' && value < (rule.value as number)) {
          errors.push(rule.message);
        }
        break;
        
      case 'max':
        if (typeof value === 'number' && value > (rule.value as number)) {
          errors.push(rule.message);
        }
        break;
    }
  });
  
  return errors;
}