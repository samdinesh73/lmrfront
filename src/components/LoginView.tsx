'use client';

import React, { useState } from 'react';
import { loginRequest } from '@/lib/api';
import type { User } from '@/types/crm';

interface LoginViewProps {
  onSuccess: (token: string, user: User) => void;
}

export function LoginView({ onSuccess }: LoginViewProps) {
  const [email, setEmail] = useState('admin@lmrdevelopers.com');
  const [password, setPassword] = useState('Lmr@1234');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await loginRequest(email, password);
      onSuccess(data.token, data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  }

  function fillQuickAccount(accountEmail: string) {
    setEmail(accountEmail);
    setPassword('Lmr@1234');
    setError('');
  }

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#f6f7f9] p-4 sm:p-6">
      <div className="max-w-[420px] w-full mx-auto">
        <div className="bg-white border border-[#dce1e7] rounded-[4px] border-t-[3px] border-t-[#08306e] p-6 sm:p-8">
          {/* Logo Header */}
          <div className="pb-5 mb-6 border-b border-[#eceff3]">
            <img
              src="/lmr-logo.png"
              alt="LMR Property Developers"
              className="h-12 w-auto object-contain mb-3"
            />
            <h1 className="text-base font-semibold text-[#111827] tracking-tight">
              CRM &amp; Telecalling Sign In
            </h1>
            <p className="text-xs text-[#6b7280] mt-0.5">
              Access lead distribution, call logs, and site visit follow-ups.
            </p>
          </div>

          {error && (
            <div className="mb-4 px-3 py-2.5 bg-[#fef2f2] border border-[#fecaca] rounded-[3px] text-xs font-medium text-[#991b1b]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@lmrdevelopers.com"
                className="w-full px-3 py-2 text-sm bg-white border border-[#c7cfd9] rounded-[3px] text-[#111827] placeholder-[#9ca3af] focus:outline-none focus:border-[#08306e]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full px-3 py-2 text-sm bg-white border border-[#c7cfd9] rounded-[3px] text-[#111827] placeholder-[#9ca3af] focus:outline-none focus:border-[#08306e]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-[3px] bg-[#08306e] hover:bg-[#062554] text-white text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          {/* Demo Accounts */}
          <div className="mt-6 pt-5 border-t border-[#eceff3]">
            <p className="text-[11px] font-medium text-[#6b7280] mb-2">
              Demo accounts (Password: <span className="font-mono text-[#111827]">Lmr@1234</span>)
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => fillQuickAccount('admin@lmrdevelopers.com')}
                className="text-[11px] font-medium px-2 py-1.5 rounded-[3px] bg-[#f6f7f9] hover:bg-[#eceff3] text-[#08306e] border border-[#dce1e7] transition-colors cursor-pointer"
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => fillQuickAccount('priya@lmrdevelopers.com')}
                className="text-[11px] font-medium px-2 py-1.5 rounded-[3px] bg-[#f6f7f9] hover:bg-[#eceff3] text-[#16732d] border border-[#dce1e7] transition-colors cursor-pointer"
              >
                Priya
              </button>
              <button
                type="button"
                onClick={() => fillQuickAccount('karthik@lmrdevelopers.com')}
                className="text-[11px] font-medium px-2 py-1.5 rounded-[3px] bg-[#f6f7f9] hover:bg-[#eceff3] text-[#16732d] border border-[#dce1e7] transition-colors cursor-pointer"
              >
                Karthik
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] text-[#6b7280] mt-4">
          LMR Property Developers • Internal Operations Portal
        </p>
      </div>
    </div>
  );
}
