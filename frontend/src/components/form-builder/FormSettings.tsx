import React, { useState, useEffect } from 'react';
import { Settings, Save, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { SalesforceConnection } from '../../types';
import { EmailConfig } from './EmailConfig';

interface FormSettingsProps {
  onClose: () => void;
  onSave: (config: any) => void;
  currentConfig?: any;
}

export function FormSettings({ onClose, onSave, currentConfig }: FormSettingsProps) {
  const [connections, setConnections] = useState<SalesforceConnection[]>([]);
  const [selectedConnectionId, setSelectedConnectionId] = useState<string>(
    currentConfig?.salesforceConfig?.connectionId || ''
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'salesforce' | 'email'>('salesforce');

  useEffect(() => {
    loadConnections();
  }, []);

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
      } else {
        setError('Failed to load Salesforce connections');
      }
    } catch (err) {
      setError('Failed to load Salesforce connections');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    const config = {
      ...currentConfig,
      salesforceConfig: selectedConnectionId ? {
        connectionId: selectedConnectionId,
        objectMappings: currentConfig?.salesforceConfig?.objectMappings || []
      } : null
    };
    
    onSave(config);
  };

  const handleEmailConfigUpdate = (updatedConfig: any) => {
    // Email config is updated directly through the callback
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-gray-500" />
            <h2 className="text-lg font-semibold text-gray-900">Form Settings</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded"
          >
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          {[
            { id: 'salesforce', label: 'Salesforce' },
            { id: 'email', label: 'Email' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(90vh-180px)]">
          <div className="p-6 space-y-6">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                <span className="text-sm text-red-700">{error}</span>
              </div>
            )}

            {activeTab === 'salesforce' && (
              <>
                {loading && (
                  <div className="text-center py-4">
                    <div className="animate-spin w-6 h-6 border-2 border-primary-600 border-t-transparent rounded-full mx-auto"></div>
                    <p className="text-sm text-gray-500 mt-2">Loading connections...</p>
                  </div>
                )}

                {!loading && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Salesforce Connection
                    </label>
                    <select
                      value={selectedConnectionId}
                      onChange={(e) => setSelectedConnectionId(e.target.value)}
                      className="input"
                    >
                      <option value="">No Salesforce integration</option>
                      {connections.map((conn) => (
                        <option key={conn.id} value={conn.id}>
                          {conn.orgId} ({conn.instanceUrl})
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-gray-500 mt-1">
                      Select a Salesforce connection to enable form submission sync
                    </p>
                  </div>
                )}
              </>
            )}

            {activeTab === 'email' && (
              <EmailConfig
                config={currentConfig}
                onUpdate={handleEmailConfigUpdate}
              />
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} leftIcon={<Save className="w-4 h-4" />}>
            Save Settings
          </Button>
        </div>
      </div>
    </div>
  );
}