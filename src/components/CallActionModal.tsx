'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { Lead, LeadStatus } from '@/types/crm';
import { formatDisplayDateTime, toDateTimeLocalValue } from '@/lib/dateUtils';
import { getRecordingStreamUrl, logLeadCall } from '@/lib/api';
import { StatusBadge } from './StatusBadge';
import { useToast } from './ToastProvider';

interface CallActionModalProps {
  lead: Lead | null;
  onClose: () => void;
  onSaved: (updatedLead: Lead) => void;
}

export function CallActionModal({
  lead,
  onClose,
  onSaved,
}: CallActionModalProps) {
  const { showToast } = useToast();
  const [status, setStatus] = useState<LeadStatus>('FOLLOW_UP');
  const [nextFollowUp, setNextFollowUp] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const [timerActive, setTimerActive] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (lead) {
      setStatus(lead.status === 'NEW' ? 'FOLLOW_UP' : lead.status);
      setNextFollowUp(toDateTimeLocalValue(lead.nextFollowUp, 11));
      setNote('');
      setTimerActive(false);
      setTimerSeconds(0);
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [lead]);

  if (!lead) return null;

  function startCallTimer() {
    if (intervalRef.current) return;
    setTimerActive(true);
    setTimerSeconds(0);
    intervalRef.current = setInterval(() => {
      setTimerSeconds((s) => s + 1);
    }, 1000);
  }

  function appendQuickNote(snippet: string) {
    setNote((prev) => (prev.trim() ? `${prev.trim()} ${snippet}` : snippet));
  }

  function formatTimer(secs: number) {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!lead) return;
    setSaving(true);
    try {
      const duration = timerSeconds > 0 ? formatTimer(timerSeconds) : '01:15';
      const isoFollowUp =
        status === 'CLOSED' || status === 'NOT_INTERESTED' || !nextFollowUp
          ? null
          : new Date(nextFollowUp).toISOString();

      const { lead: updatedLead } = await logLeadCall(lead.id, {
        status,
        nextFollowUp: isoFollowUp,
        note: note.trim(),
        duration,
      });

      showToast(
        `Call logged & synced to Admin Dashboard for ${lead.name}.`,
        'success'
      );
      onSaved(updatedLead);
      onClose();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save call log.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  }

  const cleanPhone = lead.phone.replace(/[^+\d]/g, '');

  return (
    <div className="fixed inset-0 z-40 bg-[#0f172a]/40 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-[4px] border border-[#c7cfd9] border-t-[3px] border-t-[#08306e] shadow-lg max-w-2xl w-full overflow-hidden my-auto">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#fafbfc] border-b border-[#dce1e7] flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase tracking-wider font-semibold text-[#08306e] tabular-nums">
              Telecalling Console · {lead.leadCode}
            </span>
            <h3 className="text-base font-semibold text-[#111827] mt-0.5">
              {lead.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-[3px] text-[#6b7280] hover:text-[#111827] hover:bg-[#eceff3] transition-colors"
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

        <div className="p-5 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Property Context & Dialer */}
          <div className="bg-[#fafbfc] rounded-[3px] p-3.5 border border-[#dce1e7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#111827] tabular-nums">
                <span>{lead.phone}</span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-[3px] bg-[#f1f4f7] border border-[#dce1e7] text-[#374151]">
                  {lead.source}
                </span>
              </div>
              <p className="text-xs text-[#4b5563]">
                <span className="font-medium text-[#111827]">
                  {lead.propertyInterest}
                </span>{' '}
                · Budget:{' '}
                <span className="font-semibold text-[#16732d]">
                  {lead.budget}
                </span>{' '}
                · Loc: <span>{lead.location}</span>
              </p>
              {lead.email && (
                <p className="text-xs text-[#08306e] font-medium">
                  {lead.email}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href={`tel:${cleanPhone}`}
                onClick={startCallTimer}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[3px] bg-[#16732d] hover:bg-[#115a23] text-white text-xs font-medium transition-colors"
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
                <span>{timerActive ? 'Call Active' : 'Dial & Start Timer'}</span>
              </a>
              {timerActive && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-[3px] bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] text-xs font-mono font-semibold tabular-nums">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#dc2626]" />
                  <span>{formatTimer(timerSeconds)}</span>
                </div>
              )}
            </div>
          </div>

          {Array.isArray(lead.extraData) && lead.extraData.length > 0 && (
            <details className="rounded-[3px] border border-[#dce1e7] bg-[#fafbfc] p-3">
              <summary className="cursor-pointer text-xs font-semibold text-[#08306e] select-none">
                View All Imported CSV Columns ({lead.extraData.length})
              </summary>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2.5">
                {lead.extraData.map((item, idx) => (
                  <div
                    key={`${item.key}-${idx}`}
                    className="bg-white rounded-[3px] p-2 border border-[#eceff3]"
                  >
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-[#6b7280]">
                      {item.label}
                    </div>
                    <div className="text-xs font-medium text-[#111827] mt-0.5 break-words">
                      {item.value || '—'}
                    </div>
                  </div>
                ))}
              </div>
            </details>
          )}

          {/* Call Disposition Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Update Lead Stage / Status *
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as LeadStatus)}
                  required
                  className="w-full px-3 py-2 text-xs bg-white border border-[#c7cfd9] rounded-[3px] text-[#111827] focus:outline-none focus:border-[#08306e]"
                >
                  <option value="FOLLOW_UP">Follow-up Required</option>
                  <option value="INTERESTED">Interested (Hot Lead)</option>
                  <option value="SITE_VISIT">Site Visit Scheduled</option>
                  <option value="CLOSED">Closed / Deal Won</option>
                  <option value="NOT_INTERESTED">Not Interested / Junk</option>
                  <option value="NEW">New (Uncontacted)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Next Follow-up / Site Visit Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  value={nextFollowUp}
                  onChange={(e) => setNextFollowUp(e.target.value)}
                  disabled={status === 'CLOSED' || status === 'NOT_INTERESTED'}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#c7cfd9] rounded-[3px] text-[#111827] focus:outline-none focus:border-[#08306e] disabled:bg-[#f1f4f7] disabled:text-[#9ca3af]"
                />
              </div>
            </div>

            <div>
              <span className="block text-[11px] font-medium text-[#6b7280] mb-1.5">
                Quick Note Templates:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  {
                    label: '+ Sent Brochure',
                    text: 'Client requested LMR brochure & floor plan on WhatsApp.',
                  },
                  {
                    label: '+ Site Visit Confirmed',
                    text: 'Confirmed family site visit for this weekend.',
                  },
                  {
                    label: '+ No Answer / Busy',
                    text: 'Call not answered / busy. Will retry later.',
                  },
                  {
                    label: '+ Ready-to-Move Req',
                    text: 'Looking for ready-to-move 3 BHK within budget.',
                  },
                ].map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => appendQuickNote(tpl.text)}
                    className="text-[11px] px-2.5 py-1 rounded-[3px] bg-[#f6f7f9] hover:bg-[#eef2f6] hover:text-[#08306e] text-[#374151] border border-[#dce1e7] transition-colors"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                Call Discussion Notes *
              </label>
              <textarea
                rows={3}
                required
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Summarize client requirements, budget feedback, preferred site visit slot..."
                className="w-full px-3 py-2 text-xs bg-white border border-[#c7cfd9] rounded-[3px] text-[#111827] placeholder-[#9ca3af] focus:outline-none focus:border-[#08306e]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#eceff3]">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-[3px] text-xs font-medium text-[#374151] bg-white border border-[#c7cfd9] hover:bg-[#f6f7f9]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-[3px] text-xs font-medium bg-[#08306e] hover:bg-[#062554] text-white transition-colors disabled:opacity-60"
              >
                {saving ? 'Syncing...' : 'Save Call Log & Sync to Admin'}
              </button>
            </div>
          </form>

          {/* Interaction History */}
          <div className="pt-4 border-t border-[#dce1e7]">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#6b7280] mb-3">
              Complete Interaction &amp; Call History
            </h4>
            <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
              {lead.callLogs.length === 0 ? (
                <p className="text-xs text-[#9ca3af] italic py-2">
                  No previous call records for this lead.
                </p>
              ) : (
                lead.callLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-[3px] bg-[#fafbfc] border border-[#dce1e7] space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#111827]">
                        {log.agentName}
                      </span>
                      <span className="text-[#6b7280] tabular-nums">
                        {formatDisplayDateTime(log.calledAt)} · Duration:{' '}
                        {log.duration}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={log.statusAfter} />
                      {log.callType && log.callType !== 'MANUAL' && (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-[3px] bg-[#f1f4f7] text-[#374151] border border-[#dce1e7]">
                          Mobile · {log.callType}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#374151] pt-0.5">{log.note}</p>
                    {log.recordingPath && (
                      <div className="mt-2 pt-2 border-t border-[#eceff3] space-y-1">
                        <span className="text-[11px] font-medium text-[#16732d] block">
                          Call Recording Attached
                        </span>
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
      </div>
    </div>
  );
}
