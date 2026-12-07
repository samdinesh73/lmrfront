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
        `Imported ${res.importedCount} leads into MySQL.`,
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
    showToast('Sample CSV downloaded.', 'info');
  }

  async function handleSeedDemoLeads() {
    setImporting(true);
    try {
      const res = await seedDemoLeads(autoDistribute);
      showToast(`Added ${res.importedCount} demo leads.`, 'success');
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
      showToast(`Removed ${res.deletedCount} leads.`, 'info');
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
      showToast('Complete CRM report exported.', 'success');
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

  const kpiItems = [
    {
      label: 'Total Leads',
      value: kpis.totalLeads,
      sub: 'Imported & manual',
      tone: 'text-[#111827]',
    },
    {
      label: 'Unassigned',
      value: kpis.unassignedLeads,
      sub: 'Awaiting allocation',
      tone: 'text-[#78350f]',
    },
    {
      label: 'Follow-ups Today',
      value: kpis.dueToday,
      sub: 'Scheduled callbacks',
      tone: 'text-[#08306e]',
    },
    {
      label: 'Site Visits',
      value: kpis.siteVisits,
      sub: 'Scheduled walkthroughs',
      tone: 'text-[#08306e]',
    },
    {
      label: 'Deals Closed',
      value: kpis.closedDeals,
      sub: 'Confirmed bookings',
      tone: 'text-[#16732d]',
    },
  ];

  return (
    <section className="space-y-5">
      {/* Unified KPI Strip */}
      <div className="bg-white border border-[#dce1e7] rounded-[4px] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-[#dce1e7]">
        {kpiItems.map((k) => (
          <div key={k.label} className="px-4 py-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-[#6b7280]">
              {k.label}
            </div>
            <div
              className={`mt-1 text-2xl font-semibold tabular-nums tracking-tight ${k.tone}`}
            >
              {k.value}
            </div>
            <div className="text-[11px] text-[#6b7280] mt-0.5">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Top Operations Row: CSV Ingestion & Telecaller Roster */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Bulk CSV Lead Import */}
        <div className="lg:col-span-6 bg-white border border-[#dce1e7] rounded-[4px] p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#eceff3]">
              <div>
                <h2 className="text-sm font-semibold text-[#111827]">
                  CSV Lead Import
                </h2>
                <p className="text-xs text-[#6b7280] mt-0.5">
                  Imports standard &amp; Meta Lead Ads columns into MySQL.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={downloadSampleCSV}
                  className="text-xs font-medium text-[#374151] hover:text-[#08306e] bg-white hover:bg-[#f6f7f9] px-2.5 py-1.5 rounded-[3px] border border-[#c7cfd9] transition-colors cursor-pointer"
                >
                  Sample CSV
                </button>
                <button
                  type="button"
                  disabled={importing}
                  onClick={handleSeedDemoLeads}
                  className="text-xs font-medium text-[#16732d] hover:bg-[#eef6f0] bg-white px-2.5 py-1.5 rounded-[3px] border border-[#b7d6bf] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  +6 Demo Leads
                </button>
              </div>
            </div>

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
              className={`mt-3.5 border border-dashed rounded-[3px] px-4 py-6 text-center transition-colors cursor-pointer ${
                dragOver
                  ? 'border-[#08306e] bg-[#f4f6f9]'
                  : 'border-[#c7cfd9] hover:border-[#08306e] bg-[#fafbfc]'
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
              <p className="text-xs font-medium text-[#111827]">
                {importing
                  ? 'Importing CSV leads to database...'
                  : 'Drop a .csv file here, or click to select from computer'}
              </p>
              <p className="mt-1 text-[11px] text-[#6b7280]">
                All standard &amp; custom questionnaire columns are stored and viewable.
              </p>
            </div>
          </div>

          <div className="mt-3.5 pt-3 border-t border-[#eceff3] flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-[#4b5563] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoDistribute}
                onChange={(e) => setAutoDistribute(e.target.checked)}
                className="rounded-[2px] border-[#c7cfd9] accent-[#08306e] w-3.5 h-3.5"
              />
              <span>Auto-distribute evenly among active telecallers</span>
            </label>
            <button
              type="button"
              onClick={() => setAddLeadOpen(true)}
              className="text-xs font-medium text-[#08306e] hover:underline cursor-pointer"
            >
              + Add lead manually
            </button>
          </div>
        </div>

        {/* Telecaller Roster & Activity Table */}
        <div className="lg:col-span-6 bg-white border border-[#dce1e7] rounded-[4px] flex flex-col overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#eceff3] flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#111827]">
                Telecaller Roster &amp; Activity
              </h2>
              <p className="text-xs text-[#6b7280] mt-0.5">
                Calling output, active pipeline, and closures per agent
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAddAgentOpen(true)}
              className="text-xs font-medium text-white bg-[#08306e] hover:bg-[#062554] px-3 py-1.5 rounded-[3px] transition-colors cursor-pointer"
            >
              + Add Agent
            </button>
          </div>

          <div className="flex-1 overflow-x-auto max-h-[220px]">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#f1f4f7] border-b border-[#dce1e7] text-[11px] font-semibold uppercase tracking-wider text-[#4b5563] sticky top-0">
                <tr>
                  <th className="py-2 pl-4 pr-2">Agent</th>
                  <th className="py-2 px-2 text-right">Leads</th>
                  <th className="py-2 px-2 text-right">Calls</th>
                  <th className="py-2 px-2 text-right">Visits</th>
                  <th className="py-2 px-2 text-right">Closed</th>
                  <th className="py-2 pl-2 pr-4 text-right">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eceff3] text-xs">
                {agents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-6 text-center text-[#6b7280] italic"
                    >
                      No telecallers added yet.
                    </td>
                  </tr>
                ) : (
                  agents.map((agent) => (
                    <tr
                      key={agent.id}
                      className={agent.isActive ? '' : 'opacity-60 bg-[#fafbfc]'}
                    >
                      <td className="py-2.5 pl-4 pr-2">
                        <div className="font-medium text-[#111827]">
                          {agent.name}
                        </div>
                        <div className="text-[11px] text-[#6b7280]">
                          {agent.email}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums font-medium text-[#111827]">
                        {agent.stats.assignedCount}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums text-[#374151]">
                        {agent.stats.callsMade}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums text-[#08306e] font-medium">
                        {agent.stats.siteVisitsCount}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums text-[#16732d] font-semibold">
                        {agent.stats.closedCount}
                      </td>
                      <td className="py-2.5 pl-2 pr-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleAgentStatus(agent)}
                          className={`text-[11px] font-medium px-2 py-0.5 rounded-[3px] border cursor-pointer ${
                            agent.isActive
                              ? 'bg-[#eef6f0] text-[#16732d] border-[#b7d6bf]'
                              : 'bg-[#f3f4f6] text-[#4b5563] border-[#d1d5db]'
                          }`}
                        >
                          {agent.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Master Lead Directory */}
      <div className="bg-white border border-[#dce1e7] rounded-[4px] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#dce1e7] space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#111827]">
                Lead Directory &amp; Assignment
              </h2>
              <p className="text-xs text-[#6b7280] mt-0.5">
                Click any row to view full property details, CSV columns, call logs, and audio recordings.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {extraCsvColumns.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowCsvColumns((v) => !v)}
                  className={`px-3 py-1.5 rounded-[3px] text-xs font-medium border transition-colors cursor-pointer ${
                    showCsvColumns
                      ? 'bg-[#f4f6f9] text-[#08306e] border-[#cdd6e4]'
                      : 'bg-white text-[#4b5563] border-[#c7cfd9] hover:bg-[#f6f7f9]'
                  }`}
                >
                  {showCsvColumns ? 'Hide' : 'Show'} Extra CSV Columns (
                  {extraCsvColumns.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => setStorageOpen(true)}
                className="px-3 py-1.5 rounded-[3px] text-xs font-medium bg-white text-[#374151] border border-[#c7cfd9] hover:bg-[#f6f7f9] transition-colors cursor-pointer"
              >
                Recording Storage
              </button>
              <button
                type="button"
                onClick={handleExportCSV}
                className="px-3.5 py-1.5 rounded-[3px] text-xs font-medium bg-[#08306e] hover:bg-[#062554] text-white transition-colors cursor-pointer"
              >
                Export Complete CSV
              </button>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[220px] max-w-xs">
                <svg
                  className="w-3.5 h-3.5 text-[#9ca3af] absolute left-3 top-1/2 -translate-y-1/2"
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
                  placeholder="Search name, phone, email, project..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs sm:text-sm bg-white border border-[#c7cfd9] rounded-[3px] text-[#111827] placeholder-[#9ca3af] focus:outline-none focus:border-[#08306e]"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-[#c7cfd9] rounded-[3px] text-[#111827] focus:outline-none focus:border-[#08306e]"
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
                className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-[#c7cfd9] rounded-[3px] text-[#111827] focus:outline-none focus:border-[#08306e]"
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
              <div className="flex flex-wrap items-center gap-2 bg-[#f4f6f9] border border-[#cdd6e4] px-3 py-1.5 rounded-[3px]">
                <span className="text-xs font-semibold text-[#08306e] tabular-nums">
                  {selectedIds.length} selected
                </span>
                <select
                  value={bulkAgentId}
                  onChange={(e) => setBulkAgentId(e.target.value)}
                  className="text-xs bg-white border border-[#c7cfd9] rounded-[3px] px-2 py-1 text-[#111827] focus:outline-none focus:border-[#08306e]"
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
                  className="text-xs font-medium bg-[#08306e] hover:bg-[#062554] text-white px-2.5 py-1 rounded-[3px] transition-colors cursor-pointer"
                >
                  Assign
                </button>
                <button
                  type="button"
                  onClick={handleBulkDelete}
                  className="text-xs font-medium text-[#991b1b] hover:bg-[#fef2f2] px-2 py-1 rounded-[3px] transition-colors cursor-pointer"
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
              <tr className="bg-[#f1f4f7] border-b border-[#dce1e7] text-[11px] font-semibold uppercase tracking-wider text-[#4b5563]">
                <th className="py-2.5 pl-4 pr-2 w-10">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={(e) => toggleSelectAll(e.target.checked)}
                    className="rounded-[2px] border-[#c7cfd9] accent-[#08306e] w-3.5 h-3.5 cursor-pointer"
                  />
                </th>
                <th className="py-2.5 px-3">Lead / Contact</th>
                <th className="py-2.5 px-3">Property &amp; Budget</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Assigned To</th>
                <th className="py-2.5 px-3">Next Follow-up</th>
                <th className="py-2.5 px-3">Latest Note</th>
                {showCsvColumns &&
                  extraCsvColumns.map((col) => (
                    <th
                      key={col.key}
                      className="py-2.5 px-3 min-w-[150px] max-w-[220px] border-l border-[#e4e8ee] text-[#08306e]"
                    >
                      {col.label}
                    </th>
                  ))}
                <th className="py-2.5 pl-3 pr-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eceff3] text-sm">
              {filteredLeads.map((lead) => {
                const isChecked = selectedIds.includes(lead.id);
                const latestLog = lead.callLogs?.[0] || null;
                const dueToday = isTodayIso(lead.nextFollowUp);
                const hasRecording = lead.callLogs?.some((l) => l.recordingPath);

                return (
                  <tr
                    key={lead.id}
                    onClick={() => setDetailsLead(lead)}
                    className={`cursor-pointer transition-colors ${
                      isChecked
                        ? 'bg-[#f4f6f9]'
                        : 'hover:bg-[#fafbfc]'
                    }`}
                  >
                    <td
                      className="py-3 pl-4 pr-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => toggleOne(lead.id, e.target.checked)}
                        className="rounded-[2px] border-[#c7cfd9] accent-[#08306e] w-3.5 h-3.5 cursor-pointer"
                      />
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-[#111827] hover:text-[#08306e] text-xs sm:text-sm">
                        {lead.name}
                      </div>
                      <div className="text-xs text-[#4b5563] tabular-nums flex items-center gap-1.5 mt-0.5">
                        <span>{lead.phone}</span>
                        <span className="text-[10px] px-1.5 py-0.2 bg-[#f1f4f7] text-[#4b5563] border border-[#dce1e7] rounded-[2px]">
                          {lead.source}
                        </span>
                      </div>
                      {lead.email && (
                        <div className="text-[11px] text-[#6b7280] mt-0.5 truncate max-w-[200px]">
                          {lead.email}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-xs font-medium text-[#111827]">
                        {lead.propertyInterest}
                      </div>
                      <div className="text-[11px] text-[#6b7280] mt-0.5">
                        <span className="font-semibold text-[#16732d]">
                          {lead.budget}
                        </span>{' '}
                        · {lead.location}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={lead.status} />
                    </td>
                    <td
                      className="py-3 px-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <select
                        value={lead.assignedToId ? String(lead.assignedToId) : ''}
                        onChange={(e) =>
                          handleSingleAssign(lead, e.target.value)
                        }
                        className={`text-xs rounded-[3px] px-2 py-1 border focus:outline-none focus:border-[#08306e] ${
                          lead.assignedToId
                            ? 'bg-white border-[#c7cfd9] text-[#111827]'
                            : 'bg-[#faf8f4] border-[#e5dcc8] text-[#78350f]'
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
                    <td className="py-3 px-3 text-xs tabular-nums">
                      {lead.nextFollowUp ? (
                        <span
                          className={
                            dueToday
                              ? 'font-semibold text-[#08306e]'
                              : 'text-[#4b5563]'
                          }
                        >
                          {formatDisplayDateTime(lead.nextFollowUp)}
                        </span>
                      ) : (
                        <span className="text-[#9ca3af]">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3 max-w-xs">
                      {latestLog ? (
                        <div>
                          <div
                            className="text-xs text-[#374151] line-clamp-2"
                            title={latestLog.note}
                          >
                            {latestLog.note}
                          </div>
                          <div className="text-[10px] text-[#6b7280] mt-0.5">
                            {latestLog.agentName} ·{' '}
                            {formatDisplayDateTime(latestLog.calledAt)}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-[#9ca3af]">
                          No calls yet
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
                            className="py-3 px-3 text-xs text-[#374151] border-l border-[#f1f4f7] max-w-[220px]"
                          >
                            {match?.value ? (
                              <span className="line-clamp-2" title={match.value}>
                                {match.value}
                              </span>
                            ) : (
                              <span className="text-[#9ca3af]">—</span>
                            )}
                          </td>
                        );
                      })}
                    <td
                      className="py-3 pl-3 pr-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setDetailsLead(lead)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#08306e] hover:bg-[#f4f6f9] border border-[#cdd6e4] px-2.5 py-1 rounded-[3px] transition-colors cursor-pointer"
                      >
                        <span>View ({lead.callLogs.length})</span>
                        {hasRecording && (
                          <span
                            title="Has call recording"
                            className="w-1.5 h-1.5 rounded-full bg-[#16732d]"
                          />
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredLeads.length === 0 && (
          <div className="py-10 px-4 text-center">
            <p className="text-sm font-medium text-[#111827]">
              No matching leads found
            </p>
            <p className="text-xs text-[#6b7280] mt-1">
              Adjust your search filters or import a CSV file above.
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
