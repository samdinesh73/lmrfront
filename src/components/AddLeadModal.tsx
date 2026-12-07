'use client';

import React, { useState } from 'react';
import type { TelecallerAgent } from '@/types/crm';
import { createLead } from '@/lib/api';
import { useToast } from './ToastProvider';

interface AddLeadModalProps {
  open: boolean;
  agents: TelecallerAgent[];
  onClose: () => void;
  onCreated: () => void;
}

export function AddLeadModal({
  open,
  agents,
  onClose,
  onCreated,
}: AddLeadModalProps) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [propertyInterest, setPropertyInterest] = useState('');
  const [budget, setBudget] = useState('');
  const [location, setLocation] = useState('');
  const [assignedToId, setAssignedToId] = useState<string>('');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await createLead({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        propertyInterest: propertyInterest.trim() || 'Residential Property',
        budget: budget.trim() || 'Not Specified',
        location: location.trim() || 'City Center',
        source: 'Manual Entry',
        assignedToId: assignedToId ? Number(assignedToId) : null,
      });

      showToast(`Added lead: ${name.trim()}`, 'success');
      setName('');
      setPhone('');
      setEmail('');
      setPropertyInterest('');
      setBudget('');
      setLocation('');
      setAssignedToId('');
      onCreated();
      onClose();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to create lead.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 bg-[#0f172a]/40 flex items-center justify-center p-4">
      <div className="bg-white border border-[#c7cfd9] border-t-[3px] border-t-[#08306e] rounded-[4px] shadow-lg max-w-md w-full overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#dce1e7] flex items-center justify-between bg-[#fafbfc]">
          <h3 className="text-sm font-semibold text-[#111827]">
            Add New Lead
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-[3px] text-[#6b7280] hover:text-[#111827] cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[#374151] mb-1">
              Client Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Arjun Mehta"
              className="w-full px-3 py-2 text-sm border border-[#c7cfd9] rounded-[3px] focus:border-[#08306e] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                Phone Number *
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98401 22334"
                className="w-full px-3 py-2 text-sm border border-[#c7cfd9] rounded-[3px] focus:border-[#08306e] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="client@email.com"
                className="w-full px-3 py-2 text-sm border border-[#c7cfd9] rounded-[3px] focus:border-[#08306e] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                Property Interest
              </label>
              <input
                type="text"
                value={propertyInterest}
                onChange={(e) => setPropertyInterest(e.target.value)}
                placeholder="e.g., 3 BHK Villa"
                className="w-full px-3 py-2 text-sm border border-[#c7cfd9] rounded-[3px] focus:border-[#08306e] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                Budget
              </label>
              <input
                type="text"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="e.g., ₹1.5 Cr"
                className="w-full px-3 py-2 text-sm border border-[#c7cfd9] rounded-[3px] focus:border-[#08306e] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Thanjavur"
                className="w-full px-3 py-2 text-sm border border-[#c7cfd9] rounded-[3px] focus:border-[#08306e] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                Assign To
              </label>
              <select
                value={assignedToId}
                onChange={(e) => setAssignedToId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#c7cfd9] rounded-[3px] focus:border-[#08306e] focus:outline-none bg-white"
              >
                <option value="">Unassigned (Admin Pool)</option>
                {agents.map((a) => (
                  <option key={a.id} value={String(a.id)}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-[3px] text-xs font-medium text-[#4b5563] border border-[#c7cfd9] bg-white hover:bg-[#f6f7f9] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 rounded-[3px] text-xs font-medium bg-[#08306e] text-white hover:bg-[#062554] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Creating...' : 'Create Lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
