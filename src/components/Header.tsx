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
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-[#dce1e7]">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-2.5 gap-3">
          {/* Brand Lockup */}
          <div className="flex items-center gap-4">
            <img
              src="/lmr-logo.png"
              alt="LMR Property Developers"
              className="h-9 w-auto object-contain shrink-0"
            />
            <div className="h-6 w-px bg-[#dce1e7] hidden sm:block" />
            <div className="hidden sm:block">
              <div className="text-xs font-semibold text-[#111827] tracking-tight">
                {user.role === 'ADMIN'
                  ? 'Operations & Lead Control'
                  : 'Telecaller Workspace'}
              </div>
              <div className="text-[11px] text-[#6b7280]">
                CRM &amp; Call Follow-Up Desk
              </div>
            </div>
          </div>

          {/* Account & Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 px-2.5 py-1.5 bg-[#f6f7f9] border border-[#dce1e7] rounded-[3px] text-xs">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  user.role === 'ADMIN' ? 'bg-[#08306e]' : 'bg-[#16732d]'
                }`}
              />
              <span className="font-medium text-[#111827]">{user.name}</span>
              <span className="text-[10px] uppercase tracking-wider font-semibold text-[#6b7280]">
                {user.role === 'ADMIN' ? 'Admin' : 'Caller'}
              </span>
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#374151] hover:text-[#08306e] px-3 py-1.5 rounded-[3px] border border-[#c7cfd9] bg-white hover:bg-[#f6f7f9] transition-colors disabled:opacity-50 cursor-pointer"
            >
              <svg
                className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              Refresh
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="text-xs font-medium text-[#4b5563] hover:text-[#991b1b] px-3 py-1.5 rounded-[3px] border border-[#dce1e7] bg-white hover:bg-[#fef2f2] hover:border-[#fecaca] transition-colors cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
