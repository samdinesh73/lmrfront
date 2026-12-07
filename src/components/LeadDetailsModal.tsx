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
      className="fixed inset-0 z-40 bg-[#0f172a]/40 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#c7cfd9] border-t-[3px] border-t-[#08306e] rounded-[4px] shadow-lg max-w-2xl w-full overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Architectural Header */}
        <div className="px-5 py-4 border-b border-[#dce1e7] flex items-start justify-between gap-4 bg-[#fafbfc]">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono font-semibold text-[#08306e]">
                {detailedLead.leadCode}
              </span>
              <span className="text-[#cbd5e1]">/</span>
              <span className="text-[11px] font-medium text-[#6b7280]">
                {detailedLead.source}
              </span>
              {loadingFresh && (
                <span className="text-[11px] text-[#6b7280]">Syncing...</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-base font-semibold text-[#111827]">
                {detailedLead.name}
              </h3>
              <StatusBadge status={detailedLead.status} />
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close lead details"
            className="p-1.5 rounded-[3px] text-[#6b7280] hover:text-[#111827] hover:bg-[#e5e7eb]/50 transition-colors cursor-pointer"
          >
            <svg
              className="w-4 h-4"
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
        <div className="p-5 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* Contact Strip */}
          <div className="bg-[#f6f7f9] rounded-[3px] p-3.5 border border-[#dce1e7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
                Primary Contact
              </div>
              <div className="text-sm font-semibold text-[#111827] tabular-nums mt-0.5">
                {detailedLead.phone}
              </div>
              {detailedLead.email && (
                <a
                  href={`mailto:${detailedLead.email}`}
                  className="text-xs font-medium text-[#08306e] hover:underline mt-0.5 inline-block"
                >
                  {detailedLead.email}
                </a>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyPhone}
                className="px-3 py-1.5 rounded-[3px] text-xs font-medium bg-white border border-[#c7cfd9] text-[#374151] hover:bg-[#f1f4f7] transition-colors cursor-pointer"
              >
                Copy Phone
              </button>
              <a
                href={`tel:${cleanPhone}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] text-xs font-medium bg-[#16732d] hover:bg-[#115a23] text-white transition-colors"
              >
                Dial Number
              </a>
            </div>
          </div>

          {/* Core Property Metadata */}
          <div className="border border-[#dce1e7] rounded-[3px] grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#eceff3]">
            <div className="divide-y divide-[#eceff3]">
              <div className="p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
                  Property Interest
                </div>
                <div className="text-xs font-semibold text-[#111827] mt-1">
                  {detailedLead.propertyInterest}
                </div>
              </div>
              <div className="p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
                  Location
                </div>
                <div className="text-xs font-medium text-[#111827] mt-1">
                  {detailedLead.location}
                </div>
              </div>
              <div className="p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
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
                    className="mt-1.5 w-full text-xs font-medium rounded-[3px] px-2.5 py-1.5 border border-[#c7cfd9] bg-white text-[#111827] focus:outline-none focus:border-[#08306e]"
                  >
                    <option value="">-- Unassigned --</option>
                    {agents.map((a) => (
                      <option key={a.id} value={String(a.id)}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="text-xs font-medium text-[#111827] mt-1">
                    {detailedLead.assignedTo
                      ? detailedLead.assignedTo.name
                      : 'Unassigned'}
                  </div>
                )}
              </div>
            </div>

            <div className="divide-y divide-[#eceff3]">
              <div className="p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
                  Budget
                </div>
                <div className="text-xs font-semibold text-[#16732d] mt-1">
                  {detailedLead.budget}
                </div>
              </div>
              <div className="p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
                  Next Follow-up
                </div>
                <div
                  className={`text-xs mt-1 tabular-nums ${
                    dueToday
                      ? 'font-semibold text-[#08306e]'
                      : detailedLead.nextFollowUp
                      ? 'font-medium text-[#111827]'
                      : 'text-[#9ca3af]'
                  }`}
                >
                  {detailedLead.nextFollowUp
                    ? `${dueToday ? 'Due Today · ' : ''}${formatDisplayDateTime(
                        detailedLead.nextFollowUp
                      )}`
                    : 'Not scheduled'}
                </div>
              </div>
              <div className="p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
                  Record Timestamps
                </div>
                <div className="text-[11px] text-[#4b5563] mt-1 space-y-0.5 tabular-nums">
                  <div>
                    Created: {formatDisplayDateTime(detailedLead.createdAt)}
                  </div>
                  <div>
                    Updated: {formatDisplayDateTime(detailedLead.updatedAt)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Imported CSV Columns */}
          {Array.isArray(detailedLead.extraData) &&
            detailedLead.extraData.length > 0 && (
              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#4b5563] mb-2">
                  Imported CSV Fields ({detailedLead.extraData.length})
                </h4>
                <div className="border border-[#dce1e7] rounded-[3px] divide-y divide-[#eceff3]">
                  {detailedLead.extraData.map((item, idx) => (
                    <div
                      key={`${item.key}-${idx}`}
                      className="px-3 py-2 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 text-xs"
                    >
                      <div className="sm:col-span-5 text-[#6b7280] font-medium">
                        {item.label}
                      </div>
                      <div className="sm:col-span-7 text-[#111827] font-medium break-words">
                        {item.value || (
                          <span className="text-[#9ca3af]">—</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          {/* Call & Follow-up History */}
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#4b5563] mb-2">
              Call &amp; Follow-up History ({detailedLead.callLogs.length})
            </h4>

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {detailedLead.callLogs.length === 0 ? (
                <p className="text-xs text-[#6b7280] py-4 text-center bg-[#fafbfc] rounded-[3px] border border-dashed border-[#dce1e7]">
                  No call logs recorded for this lead yet.
                </p>
              ) : (
                detailedLead.callLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-[3px] bg-[#fafbfc] border border-[#dce1e7] space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[#111827]">
                        {log.agentName}
                      </span>
                      <span className="text-[#6b7280] tabular-nums">
                        {formatDisplayDateTime(log.calledAt)} · {log.duration}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={log.statusAfter} />
                      {log.callType && log.callType !== 'MANUAL' && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-[2px] bg-[#f1f4f7] text-[#374151] border border-[#dce1e7]">
                          Mobile · {log.callType}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#374151] pt-0.5">{log.note}</p>
                    {log.recordingPath && (
                      <div className="mt-2 pt-2 border-t border-[#e5e7eb] space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-medium text-[#16732d]">
                            Call Recording Attached
                          </span>
                          <a
                            href={getRecordingStreamUrl(log.id)}
                            download={log.recordingPath}
                            className="text-[#08306e] hover:underline font-medium"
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
        <div className="px-5 py-3 bg-[#fafbfc] border-t border-[#dce1e7] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-[3px] text-xs font-medium text-[#374151] border border-[#c7cfd9] bg-white hover:bg-[#f1f4f7] transition-colors cursor-pointer"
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
              className="px-4 py-1.5 rounded-[3px] text-xs font-medium bg-[#08306e] hover:bg-[#062554] text-white transition-colors cursor-pointer"
            >
              Call &amp; Log Follow-up
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
