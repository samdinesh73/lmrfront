'use client';

import React from 'react';
import type { User } from '@/types/crm';

interface HeaderProps {
  user: User;
  onLogout: () => void;
  onRefresh: () => void;
  refreshing: boolean;
}

export function Header({ user, onLogout, onRefresh, refreshing }: HeaderProps) {
  const companyName =
    process.env.NEXT_PUBLIC_COMPANY_NAME || 'LMR Property Developers';

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-3 gap-3">
          {/* Brand */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm shrink-0">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                  />
                </svg>
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-slate-900 text-base sm:text-lg tracking-tight">
                    {companyName}
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                    Real Estate CRM
                  </span>
                </div>
                <p className="text-xs text-slate-500 hidden sm:block">
                  Lead Distribution, CSV Import & Telecalling Operations
                </p>
              </div>
            </div>
          </div>

          {/* Active User Role Pill & Actions */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                user.role === 'ADMIN'
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-800'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  user.role === 'ADMIN'
                    ? 'bg-indigo-600'
                    : 'bg-emerald-500 animate-pulse'
                }`}
              />
              <span>
                {user.role === 'ADMIN' ? 'Admin Control' : 'Telecaller'} •{' '}
                {user.name}
              </span>
            </div>

            <button
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-indigo-700 px-3 py-2 rounded-xl border border-slate-200 hover:border-indigo-200 bg-white hover:bg-indigo-50/40 transition-colors disabled:opacity-60"
            >
              <svg
                className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              Sync
            </button>

            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100 transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
