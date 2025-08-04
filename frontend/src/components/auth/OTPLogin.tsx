import React, { useState } from 'react';
import { Mail, Lock } from 'lucide-react';
import { Button } from '../ui/Button';

interface OTPLoginProps {
  onSuccess: (tokens: { access_token: string; refresh_token: string }) => void;
  onError: (message: string) => void;
}

export function OTPLogin({ onSuccess, onError }: OTPLoginProps) {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const requestOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch('/api/v1/auth/request-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email })
      });

      if (response.ok) {
        setStep('code');
        onError(''); // Clear any previous errors
      } else {
        const errorData = await response.json();
        onError(errorData.detail || 'Failed to send OTP code');
      }
    } catch (err) {
      onError('Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch('/api/v1/auth/verify-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, code })
      });

      if (response.ok) {
        const tokens = await response.json();
        onSuccess(tokens);
      } else {
        const errorData = await response.json();
        onError(errorData.detail || 'Invalid OTP code');
      }
    } catch (err) {
      onError('Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  const goBack = () => {
    setStep('email');
    setCode('');
  };

  if (step === 'email') {
    return (
      <div className="w-full max-w-md mx-auto">
        <div className="text-center mb-8">
          <div className="mx-auto w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-4">
            <Mail className="w-6 h-6 text-primary-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Sign in with OTP</h2>
          <p className="text-gray-600">Enter your email to receive a verification code</p>
        </div>

        <form onSubmit={requestOTP} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="input"
              placeholder="Enter your email"
            />
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={loading || !email}
          >
            {loading ? 'Sending...' : 'Send verification code'}
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="text-center mb-8">
        <div className="mx-auto w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-4">
          <Lock className="w-6 h-6 text-primary-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Enter verification code</h2>
        <p className="text-gray-600">
          We sent a 6-digit code to <span className="font-medium">{email}</span>
        </p>
      </div>

      <form onSubmit={verifyOTP} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Verification code
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            required
            className="input text-center text-lg font-mono tracking-widest"
            placeholder="000000"
            maxLength={6}
          />
          <p className="text-xs text-gray-500 mt-1">
            The code will expire in 10 minutes
          </p>
        </div>

        <div className="space-y-3">
          <Button
            type="submit"
            className="w-full"
            disabled={loading || code.length !== 6}
          >
            {loading ? 'Verifying...' : 'Verify code'}
          </Button>

          <button
            type="button"
            onClick={goBack}
            className="w-full text-sm text-gray-600 hover:text-gray-900 underline"
          >
            Use a different email address
          </button>
        </div>
      </form>

      <div className="mt-6 text-center">
        <button
          type="button"
          onClick={requestOTP}
          disabled={loading}
          className="text-sm text-primary-600 hover:text-primary-700 underline"
        >
          Didn't receive the code? Send again
        </button>
      </div>
    </div>
  );
}