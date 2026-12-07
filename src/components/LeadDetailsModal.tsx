'use client';

import React, { useEffect, useState } from 'react';
import type { Lead, TelecallerAgent, UserRole } from '@/types/crm';
import { fetchLeadById, getRecordingStreamUrl } from '@/lib/api';
import { formatDisplayDateTime, isTodayIso } from '@/lib/dateUtils';
import { StatusBadge } from './StatusBadge';
import { useToast } from './ToastProvider';

interface LeadDetailsModalProps {
  lead: Lead | null;
  role: UserRole;
  agents?: TelecallerAgent[];
  onClose: () => void;
  onAssign?: (lead: Lead, agentId: string) => Promise<void>;
  onOpenCallModal?: (lead: Lead) => void;
}

export function LeadDetailsModal({
  lead,
  role,
  agents = [],
  onClose,
  onAssign,
  onOpenCallModal,
}: LeadDetailsModalProps) {
  const { showToast } = useToast();
  const [detailedLead, setDetailedLead] = useState<Lead | null>(lead);
  const [loadingFresh, setLoadingFresh] = useState(false);
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    setDetailedLead(lead);
    if (!lead) return;

    let cancelled = false;
    setLoadingFresh(true);
    fetchLeadById(lead.id)
      .then((res) => {
        if (!cancelled) {
          setDetailedLead(res.lead);
        }
      })
      .catch(() => {
        // Keep existing lead summary if background refresh fails
      })
      .finally(() => {
        if (!cancelled) setLoadingFresh(false);
      });

    return () => {
      cancelled = true;
    };
  }, [lead]);

  if (!lead || !detailedLead) return null;

  const cleanPhone = detailedLead.phone.replace(/[^+\d]/g, '');
  const dueToday = isTodayIso(detailedLead.nextFollowUp);

  async function handleCopyPhone() {
    if (!detailedLead) return;
    try {
      await navigator.clipboard.writeText(detailedLead.phone);
      showToast(`Copied ${detailedLead.phone}`, 'info');
    } catch {
      showToast('Could not copy phone number.', 'error');
    }
  }

  async function handleAssigneeChange(value: string) {
    if (!onAssign || !detailedLead) return;
    setAssigning(true);
    try {
      await onAssign(detailedLead, value);
      const res = await fetchLeadById(detailedLead.id);
      setDetailedLead(res.lead);
    } finally {
      setAssigning(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
                {detailedLead.leadCode}
              </span>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-white/10 text-slate-200">
                {detailedLead.source}
              </span>
              {loadingFresh && (
                <span className="text-[10px] text-slate-400">Syncing...</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <h3 className="text-lg font-bold">{detailedLead.name}</h3>
              <StatusBadge status={detailedLead.status} />
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close lead details"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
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

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* Contact Bar */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Primary Contact
              </div>
              <div className="text-base font-bold text-slate-900 mt-0.5">
                {detailedLead.phone}
              </div>
              {detailedLead.email && (
                <a
                  href={`mailto:${detailedLead.email}`}
                  className="text-xs font-medium text-indigo-600 hover:underline mt-0.5 inline-block"
                >
                  {detailedLead.email}
                </a>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyPhone}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Copy Phone
              </button>
              <a
                href={`tel:${cleanPhone}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
              >
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                  />
                </svg>
                Dial Now
              </a>
            </div>
          </div>

          {/* Complete Property & CRM Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Property Interest
              </div>
              <div className="text-sm font-semibold text-slate-900 mt-1">
                {detailedLead.propertyInterest}
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Budget
              </div>
              <div className="text-sm font-bold text-emerald-700 mt-1">
                {detailedLead.budget}
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Preferred Location
              </div>
              <div className="text-sm font-medium text-slate-800 mt-1">
                {detailedLead.location}
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Next Follow-up
              </div>
              <div
                className={`text-sm font-semibold mt-1 ${
                  dueToday
                    ? 'text-indigo-700'
                    : detailedLead.nextFollowUp
                    ? 'text-slate-800'
                    : 'text-slate-400 italic font-normal'
                }`}
              >
                {detailedLead.nextFollowUp
                  ? `${dueToday ? 'Due Today • ' : ''}${formatDisplayDateTime(
                      detailedLead.nextFollowUp
                    )}`
                  : 'Not scheduled'}
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Assigned Telecaller
              </div>
              {role === 'ADMIN' && onAssign ? (
                <select
                  disabled={assigning}
                  value={
                    detailedLead.assignedToId
                      ? String(detailedLead.assignedToId)
                      : ''
                  }
                  onChange={(e) => handleAssigneeChange(e.target.value)}
                  className="mt-1.5 w-full text-xs font-medium rounded-lg px-2.5 py-2 border border-slate-300 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">-- Unassigned --</option>
                  {agents.map((a) => (
                    <option key={a.id} value={String(a.id)}>
                      {a.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="text-sm font-medium text-slate-800 mt-1">
                  {detailedLead.assignedTo
                    ? detailedLead.assignedTo.name
                    : 'Unassigned'}
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Lead Timeline
              </div>
              <div className="text-xs text-slate-600 mt-1 space-y-0.5">
                <div>
                  Created:{' '}
                  <span className="font-medium text-slate-800">
                    {formatDisplayDateTime(detailedLead.createdAt)}
                  </span>
                </div>
                <div>
                  Updated:{' '}
                  <span className="font-medium text-slate-800">
                    {formatDisplayDateTime(detailedLead.updatedAt)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Imported CSV Extra Columns & Questionnaire Details */}
          {Array.isArray(detailedLead.extraData) &&
            detailedLead.extraData.length > 0 && (
              <div className="pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                    Imported CSV Fields & Extra Columns (
                    {detailedLead.extraData.length})
                  </h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {detailedLead.extraData.map((item, idx) => (
                    <div
                      key={`${item.key}-${idx}`}
                      className="p-3 rounded-xl bg-indigo-50/40 border border-indigo-100"
                    >
                      <div className="text-[11px] font-semibold text-slate-500 leading-snug">
                        {item.label}
                      </div>
                      <div className="text-xs font-semibold text-slate-900 mt-1 break-words">
                        {item.value ? (
                          item.value
                        ) : (
                          <span className="text-slate-400 italic font-normal">
                            Not provided
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          {/* Complete Call & Follow-up History */}
          <div className="pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Call & Follow-up History ({detailedLead.callLogs.length})
              </h4>
            </div>

            <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
              {detailedLead.callLogs.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-3 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  No call logs recorded for this lead yet.
                </p>
              ) : (
                detailedLead.callLogs.map((log) => (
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
                    <div className="flex items-center gap-2">
                      <StatusBadge status={log.statusAfter} />
                      {log.callType && log.callType !== 'MANUAL' && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                          Mobile • {log.callType}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-700 pt-1">{log.note}</p>
                    {log.recordingPath && (
                      <div className="mt-2 pt-2 border-t border-slate-200/70 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-emerald-700">
                            Call Recording Attached
                          </span>
                          <a
                            href={getRecordingStreamUrl(log.id)}
                            download={log.recordingPath}
                            className="text-indigo-600 hover:underline font-semibold"
                          >
                            Download Audio
                          </a>
                        </div>
                        <audio
                          controls
                          preload="none"
                          src={getRecordingStreamUrl(log.id)}
                          className="w-full h-9"
                        />
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/70 transition-colors"
          >
            Close
          </button>
          {onOpenCallModal && (
            <button
              type="button"
              onClick={() => {
                const target = detailedLead;
                onClose();
                onOpenCallModal(target);
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors"
            >
              Call & Log Follow-up
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
