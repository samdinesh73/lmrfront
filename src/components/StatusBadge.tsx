'use client';

import React from 'react';
import type { LeadStatus } from '@/types/crm';
import { LEAD_STATUS_META } from '@/lib/dateUtils';

export function StatusBadge({ status }: { status: LeadStatus }) {
  const meta = LEAD_STATUS_META[status] || {
    label: status,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}
