'use client';

import React from 'react';
import type { Lead } from '@/types/crm';
import { formatDisplayDateTime } from '@/lib/dateUtils';
import { StatusBadge } from './StatusBadge';

interface HistoryInspectorModalProps {
  lead: Lead | null;
  onClose: () => void;
}

export function HistoryInspectorModal({
  lead,
  onClose,
}: HistoryInspectorModalProps) {
  if (!lead) return null;

  return (
    <div className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {lead.name} — Call Audit Trail
            </h3>
            <p className="text-xs text-slate-500">
              {lead.leadCode} • {lead.phone} • {lead.propertyInterest} (
              {lead.budget})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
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
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="p-6 max-h-[65vh] overflow-y-auto space-y-3">
          {lead.callLogs.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-4 text-center">
              No call logs recorded for this lead yet.
            </p>
          ) : (
            lead.callLogs.map((log) => (
              <div
                key={log.id}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1.5"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-800">
                    {log.agentName}
                  </span>
                  <span className="text-slate-400">
                    {formatDisplayDateTime(log.calledAt)} • Duration:{' '}
                    {log.duration}
                  </span>
                </div>
                <div>
                  <StatusBadge status={log.statusAfter} />
                </div>
                <p className="text-xs text-slate-700 pt-1">{log.note}</p>
              </div>
            ))
          )}
        </div>

        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
