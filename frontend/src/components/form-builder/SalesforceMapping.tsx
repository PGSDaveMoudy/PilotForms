import React, { useState, useEffect } from 'react';
import { FormField, SalesforceObject, SalesforceField, SalesforceFieldMapping } from '../../types';
import { Link, AlertCircle } from 'lucide-react';
import { Button } from '../ui/Button';

interface SalesforceMappingProps {
  field: FormField;
  onUpdate: (mapping: SalesforceFieldMapping | undefined) => void;
}

export function SalesforceMapping({ field, onUpdate }: SalesforceMappingProps) {
  const [salesforceObjects, setSalesforceObjects] = useState<SalesforceObject[]>([]);
  const [selectedObject, setSelectedObject] = useState<SalesforceObject | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connections, setConnections] = useState<any[]>([]);
  const [selectedConnectionId, setSelectedConnectionId] = useState<string>('');

  // Get current mapping or create default
  const currentMapping = field.salesforceMapping || {
    objectType: '',
    fieldName: '',
    action: 'insert' as const
  };

  useEffect(() => {
    loadConnections();
  }, []);

  useEffect(() => {
    if (selectedConnectionId) {
      loadSalesforceObjects();
    }
  }, [selectedConnectionId]);

  useEffect(() => {
    if (currentMapping.objectType && salesforceObjects.length > 0) {
      const obj = salesforceObjects.find(o => o.name === currentMapping.objectType);
      setSelectedObject(obj || null);
    }
  }, [currentMapping.objectType, salesforceObjects]);

  const loadConnections = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/v1/salesforce/connections', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setConnections(data);
        if (data.length > 0 && !selectedConnectionId) {
          setSelectedConnectionId(data[0].id);
        }
      } else {
        setError('Failed to load Salesforce connections');
      }
    } catch (err) {
      setError('Failed to load Salesforce connections');
    } finally {
      setLoading(false);
    }
  };

  const loadSalesforceObjects = async () => {
    if (!selectedConnectionId) return;

    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`/api/v1/salesforce/objects/${selectedConnectionId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setSalesforceObjects(data);
      } else {
        const errorData = await response.json();
        setError(errorData.detail || 'Failed to load Salesforce objects');
      }
    } catch (err) {
      setError('Failed to load Salesforce objects');
    } finally {
      setLoading(false);
    }
  };

  const handleObjectChange = (objectName: string) => {
    const obj = salesforceObjects.find(o => o.name === objectName);
    setSelectedObject(obj || null);
    
    const newMapping = {
      ...currentMapping,
      objectType: objectName,
      fieldName: '' // Reset field selection when object changes
    };
    
    onUpdate(objectName ? newMapping : undefined);
  };

  const handleFieldChange = (fieldName: string) => {
    const newMapping = {
      ...currentMapping,
      fieldName
    };
    
    onUpdate(newMapping);
  };

  const handleActionChange = (action: 'insert' | 'update' | 'upsert') => {
    const newMapping = {
      ...currentMapping,
      action
    };
    
    onUpdate(newMapping);
  };

  const handleExternalIdFieldChange = (externalIdField: string) => {
    const newMapping = {
      ...currentMapping,
      externalIdField: externalIdField || undefined
    };
    
    onUpdate(newMapping);
  };

  const clearMapping = () => {
    onUpdate(undefined);
    setSelectedObject(null);
  };

  // Filter compatible Salesforce fields based on form field type
  const getCompatibleFields = (salesforceFields: SalesforceField[]) => {
    const formFieldType = field.type;
    
    return salesforceFields.filter(sfField => {
      switch (formFieldType) {
        case 'email':
          return sfField.type === 'email';
        case 'number':
          return ['double', 'int', 'currency', 'percent'].includes(sfField.type);
        case 'date':
          return ['date', 'datetime'].includes(sfField.type);
        case 'picklist':
        case 'radio':
          return sfField.type === 'picklist';
        case 'checkbox':
          return sfField.type === 'boolean';
        case 'text':
        case 'textarea':
        default:
          return ['string', 'textarea', 'url', 'phone'].includes(sfField.type);
      }
    });
  };

  if (connections.length === 0) {
    return (
      <div className="text-center py-6">
        <Link className="w-12 h-12 text-gray-400 mx-auto mb-3" />
        <p className="text-sm text-gray-500 mb-4">
          No Salesforce connections found. Connect to Salesforce first to enable field mapping.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Connection Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Salesforce Connection
        </label>
        <select
          value={selectedConnectionId}
          onChange={(e) => setSelectedConnectionId(e.target.value)}
          className="input"
        >
          <option value="">Select a connection</option>
          {connections.map((conn) => (
            <option key={conn.id} value={conn.id}>
              {conn.orgId} ({conn.instanceUrl})
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-md">
          <AlertCircle className="w-4 h-4 text-red-500" />
          <span className="text-sm text-red-700">{error}</span>
        </div>
      )}

      {loading && (
        <div className="text-center py-4">
          <div className="animate-spin w-6 h-6 border-2 border-primary-600 border-t-transparent rounded-full mx-auto"></div>
          <p className="text-sm text-gray-500 mt-2">Loading Salesforce objects...</p>
        </div>
      )}

      {!loading && selectedConnectionId && salesforceObjects.length > 0 && (
        <>
          {/* Object Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Salesforce Object
            </label>
            <select
              value={currentMapping.objectType}
              onChange={(e) => handleObjectChange(e.target.value)}
              className="input"
            >
              <option value="">Select an object</option>
              {salesforceObjects.map((obj) => (
                <option key={obj.name} value={obj.name}>
                  {obj.label} ({obj.name})
                </option>
              ))}
            </select>
          </div>

          {/* Field Mapping */}
          {selectedObject && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Map to Salesforce Field
                </label>
                <select
                  value={currentMapping.fieldName}
                  onChange={(e) => handleFieldChange(e.target.value)}
                  className="input"
                >
                  <option value="">Select a field</option>
                  {getCompatibleFields(selectedObject.fields).map((field) => (
                    <option key={field.name} value={field.name}>
                      {field.label} ({field.name})
                      {field.required && ' *'}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  Only compatible field types are shown
                </p>
              </div>

              {/* Action Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Action
                </label>
                <select
                  value={currentMapping.action}
                  onChange={(e) => handleActionChange(e.target.value as 'insert' | 'update' | 'upsert')}
                  className="input"
                >
                  <option value="insert">Insert - Create new record</option>
                  <option value="update">Update - Modify existing record</option>
                  <option value="upsert">Upsert - Insert or update</option>
                </select>
              </div>

              {/* External ID Field (for upsert/update) */}
              {(currentMapping.action === 'upsert' || currentMapping.action === 'update') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    External ID Field
                  </label>
                  <select
                    value={currentMapping.externalIdField || ''}
                    onChange={(e) => handleExternalIdFieldChange(e.target.value)}
                    className="input"
                  >
                    <option value="">Select external ID field</option>
                    {selectedObject.fields
                      .filter(f => ['string', 'email'].includes(f.type))
                      .map((field) => (
                        <option key={field.name} value={field.name}>
                          {field.label} ({field.name})
                        </option>
                      ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    Field used to identify existing records for updates
                  </p>
                </div>
              )}

              {/* Clear Mapping */}
              <div className="pt-4 border-t border-gray-200">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearMapping}
                  className="text-red-600 border-red-200 hover:bg-red-50"
                >
                  Clear Mapping
                </Button>
              </div>
            </>
          )}
        </>
      )}

      {!loading && selectedConnectionId && salesforceObjects.length === 0 && !error && (
        <div className="text-center py-6">
          <p className="text-sm text-gray-500">
            No compatible Salesforce objects found
          </p>
        </div>
      )}
    </div>
  );
}