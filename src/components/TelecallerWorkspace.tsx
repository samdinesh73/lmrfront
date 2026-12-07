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
    <section className="space-y-6">
      {/* Telecaller Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-5 sm:p-6 text-white shadow-md">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 text-emerald-300 text-xs font-medium mb-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Active Telecaller Shift • LMR Property Developers
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Workspace: {user.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Prioritize today&apos;s follow-up callbacks and fresh property
              inquiries assigned to you.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="bg-white/10 border border-white/15 rounded-xl px-3.5 py-2.5 text-center">
              <div className="text-lg sm:text-xl font-bold text-amber-300">
                {kpis.dueToday}
              </div>
              <div className="text-[11px] text-slate-300">Due Today</div>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-xl px-3.5 py-2.5 text-center">
              <div className="text-lg sm:text-xl font-bold text-indigo-300">
                {kpis.newLeads}
              </div>
              <div className="text-[11px] text-slate-300">Fresh Leads</div>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-xl px-3.5 py-2.5 text-center">
              <div className="text-lg sm:text-xl font-bold text-emerald-300">
                {kpis.callsToday}
              </div>
              <div className="text-[11px] text-slate-300">Calls Today</div>
            </div>
          </div>
        </div>
      </div>

      {/* Queue Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeTab === tab.key
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <svg
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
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
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
          />
        </div>
      </div>

      {/* Leads Grid */}
      {queueLeads.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center mb-3">
            <svg
              className="w-6 h-6"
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
          <h3 className="text-base font-bold text-slate-900">Queue Clear!</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            No leads match this filter right now. Switch tabs above or ask the
            Admin to assign more imported leads to your queue.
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
                className={`cursor-pointer bg-white rounded-2xl border shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between gap-4 ${
                  dueToday
                    ? 'border-indigo-300 ring-1 ring-indigo-100'
                    : 'border-slate-200'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-slate-900 hover:text-indigo-600 text-base">
                        {lead.name}
                      </h3>
                      <p className="text-xs font-medium text-slate-500 mt-0.5">
                        {lead.phone} •{' '}
                        <span className="text-slate-400">{lead.source}</span>
                      </p>
                      {lead.email && (
                        <p className="text-[11px] text-indigo-600 mt-0.5 truncate">
                          {lead.email}
                        </p>
                      )}
                    </div>
                    <StatusBadge status={lead.status} />
                  </div>

                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Interest:</span>
                      <span className="font-semibold text-slate-800">
                        {lead.propertyInterest}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Budget:</span>
                      <span className="font-bold text-emerald-700">
                        {lead.budget}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Location:</span>
                      <span className="font-medium text-slate-700">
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
                            className="text-[10px] px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100"
                            title={`${f.label}: ${f.value}`}
                          >
                            {f.value}
                          </span>
                        ))}
                      {lead.extraData.length > 4 && (
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                          +{lead.extraData.length - 4} more columns
                        </span>
                      )}
                    </div>
                  )}

                  {lead.nextFollowUp && (
                    <div
                      className={`flex items-center gap-2 text-xs px-3 py-2 rounded-xl ${
                        dueToday
                          ? 'bg-amber-50 text-amber-800 border border-amber-200/70 font-semibold'
                          : 'bg-slate-50 text-slate-600'
                      }`}
                    >
                      <span>
                        {dueToday ? 'Due Today:' : 'Scheduled:'}{' '}
                        {formatDisplayDateTime(lead.nextFollowUp)}
                      </span>
                    </div>
                  )}

                  <div className="text-xs text-slate-600 bg-slate-50/60 rounded-lg p-2.5 border border-dashed border-slate-200">
                    {latestLog ? (
                      <>
                        <span className="font-semibold text-slate-700">
                          Last note:
                        </span>{' '}
                        &ldquo;{latestLog.note}&rdquo;
                      </>
                    ) : (
                      <span className="text-slate-400 italic">
                        No calls made yet. Ready for initial pitch.
                      </span>
                    )}
                  </div>
                </div>

                <div
                  className="pt-2 border-t border-slate-100 flex items-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setDetailsLead(lead)}
                    className="py-2.5 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                  >
                    Details ({lead.callLogs.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveLead(lead)}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors"
                  >
                    Call & Log Follow-up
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
