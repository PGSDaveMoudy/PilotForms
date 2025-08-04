import React, { useState, useEffect } from 'react';
import { Code, Copy, ExternalLink, Eye, CheckCircle } from 'lucide-react';
import { Button } from '../ui/Button';

interface EmbedData {
  form_id: string;
  form_title: string;
  embed_url: string;
  iframe_code: string;
  script_code: string;
  direct_url: string;
}

interface EmbedGeneratorProps {
  formId: string;
  onClose?: () => void;
}

export function EmbedGenerator({ formId, onClose }: EmbedGeneratorProps) {
  const [embedData, setEmbedData] = useState<EmbedData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  
  // Configuration options
  const [theme, setTheme] = useState('light');
  const [width, setWidth] = useState('100%');
  const [height, setHeight] = useState('600px');
  const [codeType, setCodeType] = useState<'iframe' | 'script'>('iframe');

  useEffect(() => {
    loadEmbedData();
  }, [formId, theme, width, height]);

  const loadEmbedData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        theme,
        width,
        height
      });
      
      const response = await fetch(`/api/v1/public/forms/${formId}/embed?${params}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setEmbedData(data);
      } else {
        setError('Failed to generate embed code');
      }
    } catch (err) {
      setError('Failed to generate embed code');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      setTimeout(() => setCopied(null), 2000);
    } catch (err) {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(type);
      setTimeout(() => setCopied(null), 2000);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded w-1/4"></div>
            <div className="h-10 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !embedData) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <p className="text-red-700">{error || 'Failed to load embed data'}</p>
      </div>
    );
  }

  const currentCode = codeType === 'iframe' ? embedData.iframe_code : embedData.script_code;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Code className="w-5 h-5" />
            Embed Form
          </h3>
          <p className="text-gray-500">Share your form by embedding it on your website</p>
        </div>
        {onClose && (
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        )}
      </div>

      {/* Form Details */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h4 className="font-medium text-gray-900 mb-2">{embedData.form_title}</h4>
        <p className="text-sm text-gray-600">Form ID: {embedData.form_id}</p>
      </div>

      {/* Configuration Options */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Theme
          </label>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            className="input"
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Width
          </label>
          <select
            value={width}
            onChange={(e) => setWidth(e.target.value)}
            className="input"
          >
            <option value="100%">100%</option>
            <option value="800px">800px</option>
            <option value="600px">600px</option>
            <option value="400px">400px</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Height
          </label>
          <select
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            className="input"
          >
            <option value="600px">600px</option>
            <option value="800px">800px</option>
            <option value="500px">500px</option>
            <option value="400px">400px</option>
          </select>
        </div>
      </div>

      {/* Code Type Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">
          Embed Method
        </label>
        <div className="flex gap-4">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              value="iframe"
              checked={codeType === 'iframe'}
              onChange={(e) => setCodeType(e.target.value as 'iframe' | 'script')}
              className="text-primary-600 focus:ring-primary-500"
            />
            <span className="text-sm text-gray-700">HTML Iframe (Recommended)</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              value="script"
              checked={codeType === 'script'}
              onChange={(e) => setCodeType(e.target.value as 'iframe' | 'script')}
              className="text-primary-600 focus:ring-primary-500"
            />
            <span className="text-sm text-gray-700">JavaScript Embed</span>
          </label>
        </div>
      </div>

      {/* Embed Code */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="block text-sm font-medium text-gray-700">
            {codeType === 'iframe' ? 'HTML Iframe Code' : 'JavaScript Embed Code'}
          </label>
          <Button
            variant="outline"
            size="sm"
            onClick={() => copyToClipboard(currentCode, 'embed')}
            leftIcon={copied === 'embed' ? <CheckCircle className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          >
            {copied === 'embed' ? 'Copied!' : 'Copy Code'}
          </Button>
        </div>
        <div className="relative">
          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm">
            <code>{currentCode}</code>
          </pre>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          {codeType === 'iframe' 
            ? 'Paste this HTML code into your website where you want the form to appear.'
            : 'Paste this JavaScript code into your website. It will automatically create the form embed.'
          }
        </p>
      </div>

      {/* Direct Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Direct Form URL
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={embedData.direct_url}
              readOnly
              className="input flex-1 bg-gray-50"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => copyToClipboard(embedData.direct_url, 'direct')}
              leftIcon={copied === 'direct' ? <CheckCircle className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            >
              {copied === 'direct' ? 'Copied!' : 'Copy'}
            </Button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Embed URL
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={embedData.embed_url}
              readOnly
              className="input flex-1 bg-gray-50"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => copyToClipboard(embedData.embed_url, 'embed_url')}
              leftIcon={copied === 'embed_url' ? <CheckCircle className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            >
              {copied === 'embed_url' ? 'Copied!' : 'Copy'}
            </Button>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-3 pt-4 border-t border-gray-200">
        <Button
          onClick={() => window.open(embedData.direct_url, '_blank')}
          leftIcon={<ExternalLink className="w-4 h-4" />}
        >
          Open Form
        </Button>
        <Button
          variant="outline"
          onClick={() => window.open(embedData.embed_url, '_blank')}
          leftIcon={<Eye className="w-4 h-4" />}
        >
          Preview Embed
        </Button>
      </div>

      {/* Usage Instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-medium text-blue-900 mb-2">How to use:</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>1. Copy the embed code above</li>
          <li>2. Paste it into your website's HTML where you want the form to appear</li>
          <li>3. Your form will automatically appear and collect submissions</li>
          <li>4. All submissions will be processed according to your form settings</li>
        </ul>
      </div>
    </div>
  );
}