// Core Types for PilotForms

export interface User {
  id: string;
  email: string;
  fullName?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SalesforceConnection {
  id: string;
  userId: string;
  orgId: string;
  instanceUrl: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FormField {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  required: boolean;
  validation?: ValidationRule[];
  conditionalLogic?: ConditionalRule[];
  salesforceMapping?: SalesforceFieldMapping;
  options?: FieldOption[];
  settings?: Record<string, any>;
}

export type FieldType = 
  | 'text'
  | 'email'
  | 'number'
  | 'date'
  | 'picklist'
  | 'checkbox'
  | 'multiselect'
  | 'file'
  | 'signature'
  | 'radio'
  | 'heading'
  | 'divider'
  | 'textarea';

export interface FieldOption {
  id: string;
  label: string;
  value: string;
}

export interface ValidationRule {
  type: 'required' | 'minLength' | 'maxLength' | 'pattern' | 'min' | 'max';
  value?: string | number;
  message: string;
}

export interface ConditionalRule {
  fieldId: string;
  operator: 'equals' | 'notEquals' | 'contains' | 'isEmpty' | 'notEmpty';
  value: string;
  action: 'show' | 'hide' | 'require' | 'setValue';
}

export interface SalesforceFieldMapping {
  objectType: string;
  fieldName: string;
  action: 'insert' | 'update' | 'upsert';
  externalIdField?: string;
}

export interface Form {
  id: string;
  userId: string;
  title: string;
  description?: string;
  fields: FormField[];
  salesforceConfig?: SalesforceConfig;
  emailConfig?: EmailConfig;
  settings: FormSettings;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SalesforceConfig {
  connectionId: string;
  objectMappings: ObjectMapping[];
}

export interface ObjectMapping {
  objectType: string;
  action: 'insert' | 'update' | 'upsert';
  externalIdField?: string;
  fieldMappings: Record<string, string>;
}

export interface EmailConfig {
  useCustomSMTP: boolean;
  smtpConfig?: SMTPConfig;
  confirmationEmail?: {
    enabled: boolean;
    subject: string;
    template: string;
  };
  notificationEmails?: string[];
}

export interface SMTPConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  useTLS: boolean;
}

export interface FormSettings {
  layout: LayoutSettings;
  branding: BrandingSettings;
  behavior: BehaviorSettings;
}

export interface LayoutSettings {
  columns: number;
  spacing: 'compact' | 'normal' | 'relaxed';
  mobileBreakpoint: number;
}

export interface BrandingSettings {
  logo?: string;
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  customCSS?: string;
}

export interface BehaviorSettings {
  redirectUrl?: string;
  successMessage: string;
  showProgressBar: boolean;
  allowDrafts: boolean;
  captchaEnabled: boolean;
}

export interface FormSubmission {
  id: string;
  formId: string;
  data: Record<string, any>;
  salesforceId?: string;
  status: 'pending' | 'success' | 'failed';
  errorMessage?: string;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

export interface EmailLog {
  id: string;
  formId?: string;
  submissionId?: string;
  recipientEmail: string;
  subject?: string;
  status: 'pending' | 'sent' | 'failed';
  errorMessage?: string;
  sentAt?: string;
  createdAt: string;
}

export interface SalesforceObject {
  name: string;
  label: string;
  fields: SalesforceField[];
}

export interface SalesforceField {
  name: string;
  label: string;
  type: string;
  required: boolean;
  picklistValues?: { label: string; value: string }[];
}

// UI Component Types
export interface DragDropItem {
  id: string;
  type: FieldType;
  data?: Partial<FormField>;
}

export interface DropZone {
  id: string;
  accepts: FieldType[];
  items: DragDropItem[];
}

// API Response Types
export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends APIResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}