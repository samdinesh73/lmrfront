'use client';

import React, { useMemo, useRef, useState } from 'react';
import type { AdminKpis, Lead, TelecallerAgent } from '@/types/crm';
import {
  assignSingleLead,
  bulkAssignLeads,
  bulkDeleteLeads,
  downloadCompleteCsvReport,
  importLeadsCSVFile,
  seedDemoLeads,
  toggleAgentActive,
} from '@/lib/api';
import { formatDisplayDateTime, isTodayIso } from '@/lib/dateUtils';
import { StatusBadge } from './StatusBadge';
import { LeadDetailsModal } from './LeadDetailsModal';
import { CallActionModal } from './CallActionModal';
import { AddLeadModal } from './AddLeadModal';
import { AddTelecallerModal } from './AddTelecallerModal';
import { StorageSettingsModal } from './StorageSettingsModal';
import { useToast } from './ToastProvider';

interface AdminDashboardProps {
  leads: Lead[];
  agents: TelecallerAgent[];
  kpis: AdminKpis;
  onRefresh: () => Promise<void>;
}

export function AdminDashboard({
  leads,
  agents,
  kpis,
  onRefresh,
}: AdminDashboardProps) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [dragOver, setDragOver] = useState(false);
  const [autoDistribute, setAutoDistribute] = useState(false);
  const [importing, setImporting] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [agentFilter, setAgentFilter] = useState('ALL');

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkAgentId, setBulkAgentId] = useState<string>('');

  const [detailsLead, setDetailsLead] = useState<Lead | null>(null);
  const [callModalLead, setCallModalLead] = useState<Lead | null>(null);
  const [addLeadOpen, setAddLeadOpen] = useState(false);
  const [addAgentOpen, setAddAgentOpen] = useState(false);
  const [storageOpen, setStorageOpen] = useState(false);
  const [showCsvColumns, setShowCsvColumns] = useState(true);

  const activeAgents = useMemo(
    () => agents.filter((a) => a.isActive),
    [agents]
  );

  const filteredLeads = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return leads.filter((lead) => {
      const matchesSearch =
        !q ||
        lead.name.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        (lead.email && lead.email.toLowerCase().includes(q)) ||
        lead.propertyInterest.toLowerCase().includes(q) ||
        lead.location.toLowerCase().includes(q) ||
        lead.leadCode.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === 'ALL' || lead.status === statusFilter;

      const matchesAgent =
        agentFilter === 'ALL' ||
        (agentFilter === 'UNASSIGNED' && !lead.assignedToId) ||
        String(lead.assignedToId) === agentFilter;

      return matchesSearch && matchesStatus && matchesAgent;
    });
  }, [leads, searchQuery, statusFilter, agentFilter]);

  const extraCsvColumns = useMemo(() => {
    const map = new Map<string, string>();
    for (const lead of filteredLeads) {
      if (Array.isArray(lead.extraData)) {
        for (const item of lead.extraData) {
          if (item?.key && !map.has(item.key)) {
            map.set(item.key, item.label || item.key);
          }
        }
      }
    }
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [filteredLeads]);

  const allVisibleSelected =
    filteredLeads.length > 0 &&
    filteredLeads.every((l) => selectedIds.includes(l.id));

  function toggleSelectAll(checked: boolean) {
    if (checked) {
      setSelectedIds(filteredLeads.map((l) => l.id));
    } else {
      setSelectedIds([]);
    }
  }

  function toggleOne(id: number, checked: boolean) {
    setSelectedIds((prev) =>
      checked ? [...prev, id] : prev.filter((x) => x !== id)
    );
  }

  async function handleFileUpload(file: File) {
    if (
      !file.name.toLowerCase().endsWith('.csv') &&
      file.type !== 'text/csv'
    ) {
      showToast('Please upload a valid .csv file.', 'error');
      return;
    }

    setImporting(true);
    try {
      const res = await importLeadsCSVFile(file, autoDistribute);
      showToast(
        `Successfully imported ${res.importedCount} leads into MySQL!`,
        'success'
      );
      await onRefresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to import CSV file.',
        'error'
      );
    } finally {
      setImporting(false);
    }
  }

  function downloadSampleCSV() {
    const sampleRows = [
      ['Name', 'Phone', 'Property Interest', 'Budget', 'Location', 'Source'],
      ['Suresh Raina', '+91 98400 11223', '3 BHK Luxury Flat', '₹1.45 Cr', 'Adyar', '99acres'],
      ['Divya Bharathi', '+91 98841 99887', '2 BHK Ready to Move', '₹72 Lakhs', 'Tambaram', 'MagicBricks'],
      ['Harish Kalyan', '+91 97908 55443', '4 BHK Duplex Villa', '₹2.90 Cr', 'ECR', 'Instagram Ad'],
      ['Nithya Menon', '+91 94441 22339', 'Residential Plot 1800 sqft', '₹58 Lakhs', 'Oragadam', 'Housing.com'],
      ['Gautham Vasudev', '+91 99402 77881', '3 BHK Penthouse', '₹2.10 Cr', 'Nungambakkam', 'Referral'],
    ];
    const csvContent = sampleRows
      .map((r) => r.map((v) => `"${v}"`).join(','))
      .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'LMR_Sample_RealEstate_Leads.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Sample CSV downloaded! Upload it above to test import.', 'info');
  }

  async function handleSeedDemoLeads() {
    setImporting(true);
    try {
      const res = await seedDemoLeads(autoDistribute);
      showToast(
        `Added ${res.importedCount} fresh LMR real estate leads!`,
        'success'
      );
      await onRefresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to load demo leads.',
        'error'
      );
    } finally {
      setImporting(false);
    }
  }

  async function handleSingleAssign(lead: Lead, value: string) {
    const targetId = value ? Number(value) : null;
    try {
      await assignSingleLead(lead.id, targetId);
      const agent = agents.find((a) => a.id === targetId);
      showToast(
        agent
          ? `Assigned ${lead.name} to ${agent.name}`
          : `Unassigned ${lead.name}`,
        'success'
      );
      await onRefresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to assign lead.',
        'error'
      );
    }
  }

  async function handleBulkAssign() {
    if (selectedIds.length === 0) return;
    const targetId = bulkAgentId ? Number(bulkAgentId) : null;
    try {
      const res = await bulkAssignLeads(selectedIds, targetId);
      const agent = agents.find((a) => a.id === targetId);
      showToast(
        `Assigned ${res.updatedCount} leads to ${
          agent ? agent.name : 'Unassigned Pool'
        }`,
        'success'
      );
      setSelectedIds([]);
      await onRefresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Bulk assignment failed.',
        'error'
      );
    }
  }

  async function handleBulkDelete() {
    if (selectedIds.length === 0) return;
    try {
      const res = await bulkDeleteLeads(selectedIds);
      showToast(`Removed ${res.deletedCount} leads from CRM.`, 'info');
      setSelectedIds([]);
      await onRefresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to delete leads.',
        'error'
      );
    }
  }

  async function handleExportCSV() {
    try {
      await downloadCompleteCsvReport();
      showToast('Complete CRM report exported to CSV!', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to export report.',
        'error'
      );
    }
  }

  async function handleToggleAgentStatus(agent: TelecallerAgent) {
    try {
      await toggleAgentActive(agent.id, !agent.isActive);
      showToast(
        `${agent.name} marked ${!agent.isActive ? 'active' : 'inactive'}.`,
        'info'
      );
      await onRefresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to update agent status.',
        'error'
      );
    }
  }

  const kpiCards = [
    {
      label: 'Total Leads',
      value: kpis.totalLeads,
      sub: 'All imported & manual',
      accent: 'text-slate-900',
      dot: 'bg-slate-900',
    },
    {
      label: 'Unassigned Pool',
      value: kpis.unassignedLeads,
      sub: 'Awaiting telecaller',
      accent: 'text-amber-600',
      dot: 'bg-amber-600',
    },
    {
      label: 'Follow-ups Today',
      value: kpis.dueToday,
      sub: 'Scheduled callbacks',
      accent: 'text-indigo-600',
      dot: 'bg-indigo-600',
    },
    {
      label: 'Site Visits',
      value: kpis.siteVisits,
      sub: 'Property walkthroughs',
      accent: 'text-purple-600',
      dot: 'bg-purple-600',
    },
    {
      label: 'Deals Closed',
      value: kpis.closedDeals,
      sub: 'Converted bookings',
      accent: 'text-emerald-600',
      dot: 'bg-emerald-600',
    },
  ];

  return (
    <section className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {kpiCards.map((k) => (
          <div
            key={k.label}
            className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                {k.label}
              </span>
              <span className={`w-2 h-2 rounded-full ${k.dot}`} />
            </div>
            <div
              className={`my-2 text-2xl sm:text-3xl font-bold ${k.accent} tracking-tight`}
            >
              {k.value}
            </div>
            <span className="text-[11px] text-slate-400">{k.sub}</span>
          </div>
        ))}
      </div>

      {/* CSV Import & Telecaller Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* CSV Import Panel */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-600" />
                  Bulk Lead Import (.CSV)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upload property inquiries from portals (99acres, MagicBricks,
                  Meta Ads) directly into MySQL.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={downloadSampleCSV}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg border border-indigo-200/70 transition-colors"
                >
                  Sample CSV
                </button>
                <button
                  type="button"
                  disabled={importing}
                  onClick={handleSeedDemoLeads}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-200/70 transition-colors disabled:opacity-50"
                >
                  + Load 6 Demo Leads
                </button>
              </div>
            </div>

            {/* Drag & Drop Zone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const file = e.dataTransfer.files[0];
                if (file) handleFileUpload(file);
              }}
              className={`mt-3 border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer group ${
                dragOver
                  ? 'border-indigo-500 bg-indigo-50/50'
                  : 'border-slate-300 hover:border-indigo-500 bg-slate-50/70 hover:bg-indigo-50/30'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file);
                  e.target.value = '';
                }}
              />
              <div className="w-11 h-11 rounded-full bg-white border border-slate-200 shadow-xs mx-auto flex items-center justify-center text-indigo-600 group-hover:scale-105 transition-transform">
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
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
              </div>
              <p className="mt-2.5 text-sm font-semibold text-slate-800">
                {importing
                  ? 'Importing CSV leads to database...'
                  : 'Drop your .csv file here, or click to browse'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Auto-detects columns:{' '}
                <code className="bg-slate-200/70 px-1.5 py-0.5 rounded text-slate-700">
                  Name, Phone, Property Interest, Budget, Location, Source
                </code>
              </p>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoDistribute}
                onChange={(e) => setAutoDistribute(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
              />
              <span>
                Auto-distribute imported leads evenly among active telecallers
              </span>
            </label>
            <button
              type="button"
              onClick={() => setAddLeadOpen(true)}
              className="text-xs font-semibold text-slate-700 hover:text-indigo-600"
            >
              + Add Single Lead Manually
            </button>
          </div>
        </div>

        {/* Telecaller Performance */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Telecaller Performance
              </h2>
              <p className="text-xs text-slate-500">
                Live calling activity, follow-ups & deal closures
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAddAgentOpen(true)}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-2.5 py-1.5 rounded-lg"
            >
              + Add Agent
            </button>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto max-h-64 pr-1">
            {agents.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-4 text-center">
                No telecallers added yet.
              </p>
            ) : (
              agents.map((agent) => (
                <div
                  key={agent.id}
                  className={`p-3.5 rounded-xl border flex flex-col gap-2 ${
                    agent.isActive
                      ? 'bg-slate-50 border-slate-200/80'
                      : 'bg-slate-100/70 border-slate-200 opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center">
                        {agent.name.charAt(0)}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          {agent.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {agent.email} • {agent.stats.assignedCount} Assigned
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleAgentStatus(agent)}
                      className={`text-[10px] font-semibold px-2 py-1 rounded-md border ${
                        agent.isActive
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-200 text-slate-600 border-slate-300'
                      }`}
                    >
                      {agent.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 pt-1 text-center">
                    <div className="bg-white rounded-lg py-1.5 px-1 border border-slate-100">
                      <div className="text-xs font-bold text-slate-800">
                        {agent.stats.callsMade}
                      </div>
                      <div className="text-[10px] text-slate-400">Calls</div>
                    </div>
                    <div className="bg-white rounded-lg py-1.5 px-1 border border-slate-100">
                      <div className="text-xs font-bold text-amber-600">
                        {agent.stats.activeCount}
                      </div>
                      <div className="text-[10px] text-slate-400">Active</div>
                    </div>
                    <div className="bg-white rounded-lg py-1.5 px-1 border border-slate-100">
                      <div className="text-xs font-bold text-purple-600">
                        {agent.stats.siteVisitsCount}
                      </div>
                      <div className="text-[10px] text-slate-400">Visits</div>
                    </div>
                    <div className="bg-white rounded-lg py-1.5 px-1 border border-slate-100">
                      <div className="text-xs font-bold text-emerald-600">
                        {agent.stats.closedCount}
                      </div>
                      <div className="text-[10px] text-slate-400">Closed</div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Master Lead Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Complete Lead Master & Assignment Control
              </h2>
              <p className="text-xs text-slate-500">
                Assign leads to telecallers, inspect live call logs, and export
                complete LMR CRM reports.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {extraCsvColumns.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowCsvColumns((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                    showCsvColumns
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {showCsvColumns ? 'Hide' : 'Show'} Extra CSV Columns (
                  {extraCsvColumns.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => setStorageOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition-colors"
              >
                Recording Storage
              </button>
              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white shadow-xs transition-colors"
              >
                Export Complete Data (.CSV)
              </button>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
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
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, phone, project..."
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="NEW">New</option>
                <option value="FOLLOW_UP">Follow-up</option>
                <option value="INTERESTED">Interested</option>
                <option value="SITE_VISIT">Site Visit</option>
                <option value="CLOSED">Closed</option>
                <option value="NOT_INTERESTED">Not Interested</option>
              </select>

              <select
                value={agentFilter}
                onChange={(e) => setAgentFilter(e.target.value)}
                className="px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Telecallers</option>
                <option value="UNASSIGNED">Unassigned Only</option>
                {agents.map((a) => (
                  <option key={a.id} value={String(a.id)}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            {selectedIds.length > 0 && (
              <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl">
                <span className="text-xs font-bold text-indigo-800">
                  {selectedIds.length} selected
                </span>
                <select
                  value={bulkAgentId}
                  onChange={(e) => setBulkAgentId(e.target.value)}
                  className="text-xs bg-white border border-indigo-200 rounded-lg px-2 py-1.5 font-medium text-slate-800 focus:outline-none"
                >
                  <option value="">-- Unassign --</option>
                  {activeAgents.map((a) => (
                    <option key={a.id} value={String(a.id)}>
                      {a.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleBulkAssign}
                  className="text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg transition-colors"
                >
                  Assign Selected
                </button>
                <button
                  type="button"
                  onClick={handleBulkDelete}
                  className="text-xs font-semibold text-rose-600 hover:bg-rose-100 px-2 py-1.5 rounded-lg transition-colors"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 pl-5 pr-2 w-10">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={(e) => toggleSelectAll(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-3">Lead / Contact</th>
                <th className="py-3 px-3">Property & Budget</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Assigned Telecaller</th>
                <th className="py-3 px-3">Next Follow-up</th>
                <th className="py-3 px-3">Latest Call Note</th>
                {showCsvColumns &&
                  extraCsvColumns.map((col) => (
                    <th
                      key={col.key}
                      className="py-3 px-3 min-w-[150px] max-w-[220px] bg-indigo-50/50 text-indigo-800"
                    >
                      {col.label}
                    </th>
                  ))}
                <th className="py-3 pl-3 pr-5 text-right">History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredLeads.map((lead) => {
                const isChecked = selectedIds.includes(lead.id);
                const latestLog = lead.callLogs?.[0] || null;
                const dueToday = isTodayIso(lead.nextFollowUp);

                return (
                  <tr
                    key={lead.id}
                    onClick={() => setDetailsLead(lead)}
                    className={`cursor-pointer hover:bg-slate-50/80 transition-colors ${
                      isChecked ? 'bg-indigo-50/40' : ''
                    }`}
                  >
                    <td
                      className="py-3.5 pl-5 pr-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => toggleOne(lead.id, e.target.checked)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                      />
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-semibold text-slate-900 hover:text-indigo-600 text-xs sm:text-sm">
                        {lead.name}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <span>{lead.phone}</span>
                        <span className="text-[10px] px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded">
                          {lead.source}
                        </span>
                      </div>
                      {lead.email && (
                        <div className="text-[11px] text-indigo-600 mt-0.5 truncate max-w-[200px]">
                          {lead.email}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="text-xs font-medium text-slate-800">
                        {lead.propertyInterest}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        <span className="font-semibold text-emerald-700">
                          {lead.budget}
                        </span>{' '}
                        • {lead.location}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusBadge status={lead.status} />
                    </td>
                    <td
                      className="py-3.5 px-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <select
                        value={lead.assignedToId ? String(lead.assignedToId) : ''}
                        onChange={(e) =>
                          handleSingleAssign(lead, e.target.value)
                        }
                        className={`text-xs font-medium rounded-lg px-2.5 py-1.5 border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                          lead.assignedToId
                            ? 'bg-white border-slate-200 text-slate-800'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                        }`}
                      >
                        <option value="">-- Unassigned --</option>
                        {activeAgents.map((a) => (
                          <option key={a.id} value={String(a.id)}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-3 text-xs">
                      {lead.nextFollowUp ? (
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            dueToday
                              ? 'text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md'
                              : 'text-slate-600'
                          }`}
                        >
                          {formatDisplayDateTime(lead.nextFollowUp)}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">
                          Not scheduled
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 max-w-xs">
                      {latestLog ? (
                        <div>
                          <div
                            className="text-xs text-slate-700 line-clamp-2"
                            title={latestLog.note}
                          >
                            {latestLog.note}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            By {latestLog.agentName} •{' '}
                            {formatDisplayDateTime(latestLog.calledAt)}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">
                          Awaiting first call
                        </span>
                      )}
                    </td>
                    {showCsvColumns &&
                      extraCsvColumns.map((col) => {
                        const match = Array.isArray(lead.extraData)
                          ? lead.extraData.find((d) => d.key === col.key)
                          : null;
                        return (
                          <td
                            key={col.key}
                            className="py-3.5 px-3 text-xs text-slate-700 bg-indigo-50/15 max-w-[220px]"
                          >
                            {match?.value ? (
                              <span className="line-clamp-2" title={match.value}>
                                {match.value}
                              </span>
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                        );
                      })}
                    <td
                      className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setDetailsLead(lead)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50/70 hover:bg-indigo-100 px-2.5 py-1.5 rounded-lg transition-colors"
                      >
                        Details ({lead.callLogs.length})
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredLeads.length === 0 && (
          <div className="py-12 px-4 text-center">
            <h3 className="text-sm font-semibold text-slate-900">
              No matching leads found
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Adjust your filters or upload a CSV file above to import property
              leads.
            </p>
          </div>
        )}
      </div>

      {/* Modals */}
      <LeadDetailsModal
        lead={detailsLead}
        role="ADMIN"
        agents={activeAgents}
        onClose={() => setDetailsLead(null)}
        onAssign={handleSingleAssign}
        onOpenCallModal={(targetLead) => setCallModalLead(targetLead)}
      />
      <CallActionModal
        lead={callModalLead}
        onClose={() => setCallModalLead(null)}
        onSaved={async () => {
          await onRefresh();
        }}
      />
      <AddLeadModal
        open={addLeadOpen}
        agents={activeAgents}
        onClose={() => setAddLeadOpen(false)}
        onCreated={onRefresh}
      />
      <AddTelecallerModal
        open={addAgentOpen}
        onClose={() => setAddAgentOpen(false)}
        onCreated={onRefresh}
      />
      <StorageSettingsModal
        open={storageOpen}
        onClose={() => setStorageOpen(false)}
      />
    </section>
  );
}
