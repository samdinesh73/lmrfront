'use client';

import React, { useMemo, useState } from 'react';
import type { Lead, TelecallerKpis, User } from '@/types/crm';
import { formatDisplayDateTime, isTodayIso } from '@/lib/dateUtils';
import { StatusBadge } from './StatusBadge';
import { CallActionModal } from './CallActionModal';
import { LeadDetailsModal } from './LeadDetailsModal';

type QueueTab = 'PRIORITY' | 'TODAY' | 'NEW' | 'SITE_VISIT' | 'ALL';

interface TelecallerWorkspaceProps {
  user: User;
  leads: Lead[];
  kpis: TelecallerKpis;
  onRefresh: () => Promise<void>;
}

export function TelecallerWorkspace({
  user,
  leads,
  kpis,
  onRefresh,
}: TelecallerWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<QueueTab>('PRIORITY');
  const [search, setSearch] = useState('');
  const [activeLead, setActiveLead] = useState<Lead | null>(null);
  const [detailsLead, setDetailsLead] = useState<Lead | null>(null);

  const queueLeads = useMemo(() => {
    const q = search.toLowerCase().trim();
    const filtered = leads.filter((l) => {
      if (q) {
        const matched =
          l.name.toLowerCase().includes(q) ||
          l.phone.toLowerCase().includes(q) ||
          (l.email && l.email.toLowerCase().includes(q)) ||
          l.propertyInterest.toLowerCase().includes(q) ||
          l.location.toLowerCase().includes(q);
        if (!matched) return false;
      }

      switch (activeTab) {
        case 'PRIORITY':
          return l.status !== 'CLOSED' && l.status !== 'NOT_INTERESTED';
        case 'TODAY':
          return isTodayIso(l.nextFollowUp) && l.status !== 'CLOSED';
        case 'NEW':
          return l.status === 'NEW';
        case 'SITE_VISIT':
          return l.status === 'SITE_VISIT';
        case 'ALL':
        default:
          return true;
      }
    });

    return [...filtered].sort((a, b) => {
      const aToday = isTodayIso(a.nextFollowUp) ? 1 : 0;
      const bToday = isTodayIso(b.nextFollowUp) ? 1 : 0;
      if (aToday !== bToday) return bToday - aToday;
      if (a.status === 'NEW' && b.status !== 'NEW') return -1;
      if (b.status === 'NEW' && a.status !== 'NEW') return 1;
      return 0;
    });
  }, [leads, search, activeTab]);

  const tabs: { key: QueueTab; label: string }[] = [
    { key: 'PRIORITY', label: 'Priority Queue' },
    { key: 'TODAY', label: 'Due Today' },
    { key: 'NEW', label: 'Fresh / New' },
    { key: 'SITE_VISIT', label: 'Site Visits' },
    { key: 'ALL', label: 'All My Leads' },
  ];

  return (
    <section className="space-y-5">
      {/* Telecaller Summary Strip */}
      <div className="bg-white border border-[#dce1e7] border-t-[3px] border-t-[#08306e] rounded-[4px]">
        <div className="px-5 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#16732d]">
              Telecaller Workspace · LMR Property Developers
            </div>
            <h1 className="text-lg font-semibold text-[#111827] mt-0.5">
              {user.name}
            </h1>
            <p className="text-xs text-[#6b7280] mt-0.5">
              Prioritize today&apos;s follow-up callbacks and fresh property
              inquiries assigned to your queue.
            </p>
          </div>
          <div className="text-xs text-[#6b7280] tabular-nums">
            Total Assigned:{' '}
            <span className="font-semibold text-[#111827]">
              {kpis.totalAssigned}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 divide-x divide-[#eceff3] border-t border-[#eceff3] bg-[#fafbfc]">
          <div className="px-4 py-3">
            <div className="text-[11px] font-medium uppercase tracking-wider text-[#6b7280]">
              Due Today
            </div>
            <div className="text-xl font-semibold text-[#92400e] tabular-nums mt-0.5">
              {kpis.dueToday}
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-[11px] font-medium uppercase tracking-wider text-[#6b7280]">
              Fresh Leads
            </div>
            <div className="text-xl font-semibold text-[#08306e] tabular-nums mt-0.5">
              {kpis.newLeads}
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-[11px] font-medium uppercase tracking-wider text-[#6b7280]">
              Calls Today
            </div>
            <div className="text-xl font-semibold text-[#16732d] tabular-nums mt-0.5">
              {kpis.callsToday}
            </div>
          </div>
        </div>
      </div>

      {/* Queue Filter Tabs & Search */}
      <div className="bg-white border border-[#dce1e7] rounded-[4px] px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-5">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`py-3 text-xs font-medium border-b-2 transition-colors ${
                activeTab === tab.key
                  ? 'border-[#08306e] text-[#08306e] font-semibold'
                  : 'border-transparent text-[#4b5563] hover:text-[#111827]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64 py-2 sm:py-0">
          <svg
            className="w-3.5 h-3.5 text-[#6b7280] absolute left-2.5 top-1/2 -translate-y-1/2"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter my queue..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#f6f7f9] border border-[#c7cfd9] rounded-[3px] text-[#111827] placeholder-[#9ca3af] focus:outline-none focus:border-[#08306e] focus:bg-white"
          />
        </div>
      </div>

      {/* Leads Grid */}
      {queueLeads.length === 0 ? (
        <div className="bg-white rounded-[4px] border border-[#dce1e7] p-10 text-center">
          <div className="w-9 h-9 rounded-[3px] bg-[#edf7ef] border border-[#c6e5cc] text-[#16732d] mx-auto flex items-center justify-center mb-2.5">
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
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h3 className="text-sm font-semibold text-[#111827]">Queue Clear</h3>
          <p className="text-xs text-[#6b7280] mt-1 max-w-md mx-auto">
            No leads match this filter right now. Switch tabs above or ask the
            Admin to assign more leads to your queue.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {queueLeads.map((lead) => {
            const dueToday = isTodayIso(lead.nextFollowUp);
            const latestLog = lead.callLogs?.[0] || null;

            return (
              <div
                key={lead.id}
                onClick={() => setDetailsLead(lead)}
                className={`cursor-pointer bg-white rounded-[4px] border border-[#dce1e7] hover:border-[#adb7c4] transition-colors p-4 flex flex-col justify-between gap-3.5 ${
                  dueToday ? 'border-l-[3px] border-l-[#08306e]' : ''
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-[#111827] hover:text-[#08306e] text-sm truncate">
                        {lead.name}
                      </h3>
                      <p className="text-xs text-[#4b5563] tabular-nums mt-0.5">
                        {lead.phone} ·{' '}
                        <span className="text-[#6b7280]">{lead.source}</span>
                      </p>
                      {lead.email && (
                        <p className="text-[11px] text-[#08306e] mt-0.5 truncate">
                          {lead.email}
                        </p>
                      )}
                    </div>
                    <StatusBadge status={lead.status} />
                  </div>

                  <div className="bg-[#fafbfc] rounded-[3px] p-2.5 border border-[#eceff3] space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="text-[#6b7280]">Interest</span>
                      <span className="font-medium text-[#111827] text-right truncate">
                        {lead.propertyInterest}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="text-[#6b7280]">Budget</span>
                      <span className="font-semibold text-[#16732d] tabular-nums">
                        {lead.budget}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="text-[#6b7280]">Location</span>
                      <span className="font-medium text-[#374151] text-right truncate">
                        {lead.location}
                      </span>
                    </div>
                  </div>

                  {Array.isArray(lead.extraData) && lead.extraData.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {lead.extraData
                        .filter((f) => f.value && f.value.length <= 45)
                        .slice(0, 4)
                        .map((f, idx) => (
                          <span
                            key={`${f.key}-${idx}`}
                            className="text-[10px] px-1.5 py-0.5 rounded-[3px] bg-[#f1f4f7] text-[#374151] border border-[#dce1e7]"
                            title={`${f.label}: ${f.value}`}
                          >
                            {f.value}
                          </span>
                        ))}
                      {lead.extraData.length > 4 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-[3px] bg-[#f6f7f9] text-[#6b7280] border border-[#dce1e7]">
                          +{lead.extraData.length - 4} more
                        </span>
                      )}
                    </div>
                  )}

                  {lead.nextFollowUp && (
                    <div
                      className={`text-xs px-2.5 py-1.5 rounded-[3px] tabular-nums ${
                        dueToday
                          ? 'bg-[#fefce8] text-[#854d0e] border border-[#fde68a] font-medium'
                          : 'bg-[#fafbfc] text-[#4b5563] border border-[#eceff3]'
                      }`}
                    >
                      {dueToday ? 'Due Today:' : 'Scheduled:'}{' '}
                      {formatDisplayDateTime(lead.nextFollowUp)}
                    </div>
                  )}

                  <div className="text-xs text-[#4b5563] bg-[#fafbfc] rounded-[3px] p-2.5 border border-[#eceff3]">
                    {latestLog ? (
                      <>
                        <span className="font-medium text-[#111827]">
                          Last note:
                        </span>{' '}
                        &ldquo;{latestLog.note}&rdquo;
                      </>
                    ) : (
                      <span className="text-[#9ca3af] italic">
                        No calls recorded yet. Ready for initial pitch.
                      </span>
                    )}
                  </div>
                </div>

                <div
                  className="pt-2.5 border-t border-[#eceff3] flex items-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setDetailsLead(lead)}
                    className="py-2 px-3 rounded-[3px] bg-white hover:bg-[#f6f7f9] text-[#374151] border border-[#c7cfd9] text-xs font-medium transition-colors"
                  >
                    Details ({lead.callLogs.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveLead(lead)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-[3px] bg-[#08306e] hover:bg-[#062554] text-white text-xs font-medium transition-colors"
                  >
                    Call &amp; Log Follow-up
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <LeadDetailsModal
        lead={detailsLead}
        role="TELECALLER"
        onClose={() => setDetailsLead(null)}
        onOpenCallModal={(targetLead) => setActiveLead(targetLead)}
      />

      <CallActionModal
        lead={activeLead}
        onClose={() => setActiveLead(null)}
        onSaved={async () => {
          await onRefresh();
        }}
      />
    </section>
  );
}
