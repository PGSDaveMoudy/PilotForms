import React, { useState, useEffect } from 'react';
import { Eye, Download, RefreshCw, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';
import { Button } from '../ui/Button';

interface FormSubmission {
  id: string;
  form_id: string;
  data: Record<string, any>;
  salesforce_id?: string;
  status: 'pending' | 'success' | 'failed';
  error_message?: string;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

interface SubmissionsTableProps {
  formId?: string;
  showFormColumn?: boolean;
}

export function SubmissionsTable({ formId, showFormColumn = false }: SubmissionsTableProps) {
  const [submissions, setSubmissions] = useState<FormSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSubmission, setSelectedSubmission] = useState<FormSubmission | null>(null);

  useEffect(() => {
    loadSubmissions();
  }, [formId]);

  const loadSubmissions = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const url = formId 
        ? `/api/v1/forms/${formId}/submissions`
        : `/api/v1/forms/submissions`; // This endpoint would need to be created for all submissions
      
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setSubmissions(data);
      } else {
        const errorData = await response.json();
        setError(errorData.detail || 'Failed to load submissions');
      }
    } catch (err) {
      setError('Failed to load submissions');
    } finally {
      setLoading(false);
    }
  };

  const retrySubmission = async (submissionId: string) => {
    if (!formId) return;
    
    try {
      const response = await fetch(`/api/v1/forms/${formId}/submissions/${submissionId}/retry`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        await loadSubmissions(); // Reload to show updated status
      } else {
        const errorData = await response.json();
        alert(errorData.detail || 'Failed to retry submission');
      }
    } catch (err) {
      alert('Failed to retry submission');
    }
  };

  const exportSubmissions = () => {
    if (submissions.length === 0) return;

    // Convert submissions to CSV
    const headers = ['ID', 'Status', 'Created At', 'Salesforce ID', ...Object.keys(submissions[0].data)];
    const csvContent = [
      headers.join(','),
      ...submissions.map(submission => [
        submission.id,
        submission.status,
        submission.created_at,
        submission.salesforce_id || '',
        ...Object.values(submission.data).map(value => 
          typeof value === 'string' ? `"${value.replace(/"/g, '""')}"` : value
        )
      ].join(','))
    ].join('\n');

    // Download CSV
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `submissions-${formId || 'all'}-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-600" />;
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-600" />;
      default:
        return <AlertCircle className="w-4 h-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-green-100 text-green-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="animate-pulse h-6 bg-gray-200 rounded w-48"></div>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-12 bg-gray-200 rounded"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="text-center">
          <XCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
          <p className="text-red-700 mb-4">{error}</p>
          <Button onClick={loadSubmissions} leftIcon={<RefreshCw className="w-4 h-4" />}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">
            Form Submissions ({submissions.length})
          </h3>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadSubmissions}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              Refresh
            </Button>
            {submissions.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={exportSubmissions}
                leftIcon={<Download className="w-4 h-4" />}
              >
                Export CSV
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        {submissions.length === 0 ? (
          <div className="text-center py-12">
            <Eye className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-500 mb-1">No submissions yet</p>
            <p className="text-sm text-gray-400">Submissions will appear here once your form is published</p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Submitted
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Data Preview
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Salesforce
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {submissions.map((submission) => (
                <tr key={submission.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(submission.status)}
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(submission.status)}`}>
                        {submission.status}
                      </span>
                    </div>
                    {submission.error_message && (
                      <p className="text-xs text-red-600 mt-1" title={submission.error_message}>
                        {submission.error_message.length > 50 
                          ? `${submission.error_message.substring(0, 50)}...`
                          : submission.error_message
                        }
                      </p>
                    )}
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {formatDate(submission.created_at)}
                    </div>
                    <div className="text-xs text-gray-500">
                      {submission.ip_address}
                    </div>
                  </td>
                  
                  <td className="px-6 py-4">
                    <div className="max-w-xs">
                      {Object.entries(submission.data).slice(0, 2).map(([key, value]) => (
                        <div key={key} className="text-sm">
                          <span className="font-medium text-gray-600">{key}:</span>{' '}
                          <span className="text-gray-900">
                            {typeof value === 'string' && value.length > 30 
                              ? `${value.substring(0, 30)}...`
                              : String(value)
                            }
                          </span>
                        </div>
                      ))}
                      {Object.keys(submission.data).length > 2 && (
                        <div className="text-xs text-gray-500">
                          +{Object.keys(submission.data).length - 2} more fields
                        </div>
                      )}
                    </div>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    {submission.salesforce_id ? (
                      <div className="text-sm">
                        <div className="text-green-600 font-medium">Synced</div>
                        <div className="text-xs text-gray-500 font-mono">
                          {submission.salesforce_id.length > 20 
                            ? `${submission.salesforce_id.substring(0, 20)}...`
                            : submission.salesforce_id
                          }
                        </div>
                      </div>
                    ) : (
                      <span className="text-gray-400">Not synced</span>
                    )}
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedSubmission(submission)}
                        leftIcon={<Eye className="w-3 h-3" />}
                      >
                        View
                      </Button>
                      {submission.status === 'failed' && formId && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => retrySubmission(submission.id)}
                          leftIcon={<RefreshCw className="w-3 h-3" />}
                        >
                          Retry
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Submission Detail Modal */}
      {selectedSubmission && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Submission Details</h2>
              <button
                onClick={() => setSelectedSubmission(null)}
                className="p-1 hover:bg-gray-100 rounded"
              >
                ×
              </button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              <div className="space-y-6">
                {/* Metadata */}
                <div>
                  <h3 className="font-medium text-gray-900 mb-3">Submission Info</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">ID:</span>
                      <span className="ml-2 font-mono">{selectedSubmission.id}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Status:</span>
                      <span className={`ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(selectedSubmission.status)}`}>
                        {selectedSubmission.status}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">Submitted:</span>
                      <span className="ml-2">{formatDate(selectedSubmission.created_at)}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">IP Address:</span>
                      <span className="ml-2">{selectedSubmission.ip_address || 'Unknown'}</span>
                    </div>
                  </div>
                  {selectedSubmission.error_message && (
                    <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded">
                      <p className="text-sm text-red-700">{selectedSubmission.error_message}</p>
                    </div>
                  )}
                </div>

                {/* Form Data */}
                <div>
                  <h3 className="font-medium text-gray-900 mb-3">Form Data</h3>
                  <div className="space-y-3">
                    {Object.entries(selectedSubmission.data).map(([key, value]) => (
                      <div key={key} className="border border-gray-200 rounded p-3">
                        <div className="font-medium text-gray-700 mb-1">{key}</div>
                        <div className="text-gray-900">
                          {Array.isArray(value) ? value.join(', ') : String(value)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}