import React, { useState, useEffect } from 'react';
import { Calendar, TrendingUp, Users, CheckCircle, XCircle, Clock, RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';

interface FormAnalyticsData {
  form_id: string;
  form_title: string;
  period_days: number;
  total_submissions: number;
  period_submissions: number;
  success_rate: number;
  status_breakdown: {
    success: number;
    failed: number;
    pending: number;
  };
  daily_submissions: Array<{
    date: string;
    submissions: number;
  }>;
  created_at: string;
  updated_at: string;
  is_published: boolean;
}

interface FormAnalyticsProps {
  formId: string;
  onClose?: () => void;
}

export function FormAnalytics({ formId, onClose }: FormAnalyticsProps) {
  const [data, setData] = useState<FormAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [periodDays, setPeriodDays] = useState(30);

  useEffect(() => {
    loadAnalytics();
  }, [formId, periodDays]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`/api/v1/forms/${formId}/analytics?days=${periodDays}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const analyticsData = await response.json();
        setData(analyticsData);
      } else {
        const errorData = await response.json();
        setError(errorData.detail || 'Failed to load analytics');
      }
    } catch (err) {
      setError('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'text-green-600';
      case 'failed':
        return 'text-red-600';
      case 'pending':
        return 'text-yellow-600';
      default:
        return 'text-gray-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return CheckCircle;
      case 'failed':
        return XCircle;
      case 'pending':
        return Clock;
      default:
        return Clock;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-64 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-32"></div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-3/4"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-center justify-between">
          <p className="text-red-700">{error || 'Failed to load analytics'}</p>
          <Button variant="outline" onClick={loadAnalytics} leftIcon={<RefreshCw className="w-4 h-4" />}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const statusItems = [
    {
      label: 'Successful',
      count: data.status_breakdown.success,
      status: 'success'
    },
    {
      label: 'Failed',
      count: data.status_breakdown.failed,
      status: 'failed'
    },
    {
      label: 'Pending',
      count: data.status_breakdown.pending,
      status: 'pending'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{data.form_title}</h2>
          <p className="text-gray-500">
            Analytics for the last {data.period_days} days
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={periodDays}
            onChange={(e) => setPeriodDays(Number(e.target.value))}
            className="input"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          {onClose && (
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          )}
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-blue-100 p-3 rounded-lg">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Submissions</p>
              <p className="text-2xl font-bold text-gray-900">{data.total_submissions}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-green-100 p-3 rounded-lg">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Period Submissions</p>
              <p className="text-2xl font-bold text-gray-900">{data.period_submissions}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-purple-100 p-3 rounded-lg">
              <CheckCircle className="w-6 h-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Success Rate</p>
              <p className="text-2xl font-bold text-gray-900">{data.success_rate}%</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="bg-orange-100 p-3 rounded-lg">
              <Calendar className="w-6 h-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Form Status</p>
              <p className="text-2xl font-bold text-gray-900">
                {data.is_published ? 'Published' : 'Draft'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Status Breakdown */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Submission Status</h3>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {statusItems.map((item, index) => {
              const IconComponent = getStatusIcon(item.status);
              return (
                <div key={index} className="text-center">
                  <div className="flex items-center justify-center mb-2">
                    <IconComponent className={`w-8 h-8 ${getStatusColor(item.status)}`} />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{item.count}</p>
                  <p className="text-sm text-gray-500">{item.label}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Daily Submissions Chart */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Daily Submissions</h3>
        </div>
        <div className="p-6">
          {data.daily_submissions.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-500">No submissions in this period</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Simple bar chart representation */}
              <div className="grid grid-cols-7 gap-2 text-xs">
                {data.daily_submissions.slice(-7).map((day, index) => {
                  const maxSubmissions = Math.max(...data.daily_submissions.map(d => d.submissions));
                  const height = maxSubmissions > 0 ? (day.submissions / maxSubmissions) * 100 : 0;
                  
                  return (
                    <div key={index} className="text-center">
                      <div className="h-20 flex items-end justify-center mb-2">
                        <div
                          className="w-full bg-primary-500 rounded-t"
                          style={{ height: `${Math.max(height, 5)}%` }}
                          title={`${day.submissions} submissions`}
                        ></div>
                      </div>
                      <p className="text-gray-600">{formatDate(day.date)}</p>
                      <p className="font-medium">{day.submissions}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Form Details */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Form Details</h3>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Form ID</p>
              <p className="text-gray-900 font-mono text-sm">{data.form_id}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Status</p>
              <p className="text-gray-900">
                {data.is_published ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    Published
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                    Draft
                  </span>
                )}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Created</p>
              <p className="text-gray-900">{new Date(data.created_at).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Last Updated</p>
              <p className="text-gray-900">{new Date(data.updated_at).toLocaleDateString()}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}