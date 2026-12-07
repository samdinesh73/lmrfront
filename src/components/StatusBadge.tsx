'use client';

import React from 'react';
import type { LeadStatus } from '@/types/crm';
import { LEAD_STATUS_META } from '@/lib/dateUtils';

export function StatusBadge({ status }: { status: LeadStatus }) {
  const meta = LEAD_STATUS_META[status] || {
    label: status,
    dotClass: 'bg-[#6b7280]',
    badgeClass: 'bg-[#f3f4f6] text-[#374151] border-[#d1d5db]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[3px] text-[11px] font-medium border whitespace-nowrap ${meta.badgeClass}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dotClass}`} />
      {meta.label}
    </span>
  );
}
