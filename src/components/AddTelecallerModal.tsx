'use client';

import React, { useState } from 'react';
import { createAgent } from '@/lib/api';
import { useToast } from './ToastProvider';

interface AddTelecallerModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function AddTelecallerModal({
  open,
  onClose,
  onCreated,
}: AddTelecallerModalProps) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('Lmr@1234');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await createAgent({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
      });

      showToast(`Added telecaller agent: ${name.trim()}`, 'success');
      setName('');
      setEmail('');
      setPhone('');
      setPassword('Lmr@1234');
      onCreated();
      onClose();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to create agent.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 bg-[#0f172a]/40 flex items-center justify-center p-4">
      <div className="bg-white border border-[#c7cfd9] border-t-[3px] border-t-[#08306e] rounded-[4px] shadow-lg max-w-sm w-full overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#dce1e7] flex items-center justify-between bg-[#fafbfc]">
          <h3 className="text-sm font-semibold text-[#111827]">
            Add Telecaller Agent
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
              Agent Full Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Telecaller 3 - Ananya"
              className="w-full px-3 py-2 text-sm border border-[#c7cfd9] rounded-[3px] focus:border-[#08306e] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#374151] mb-1">
              Login Email *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ananya@lmrdevelopers.com"
              className="w-full px-3 py-2 text-sm border border-[#c7cfd9] rounded-[3px] focus:border-[#08306e] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#374151] mb-1">
              Phone Number
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98400 00004"
              className="w-full px-3 py-2 text-sm border border-[#c7cfd9] rounded-[3px] focus:border-[#08306e] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#374151] mb-1">
              Initial Password *
            </label>
            <input
              type="text"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#c7cfd9] rounded-[3px] focus:border-[#08306e] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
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
              {saving ? 'Adding...' : 'Add Agent'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
