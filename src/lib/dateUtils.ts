import type { LeadStatus } from '@/types/crm';

export const LEAD_STATUS_META: Record<
  LeadStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  NEW: {
    label: 'New',
    dotClass: 'bg-[#08306e]',
    badgeClass: 'bg-[#f4f6f9] text-[#08306e] border-[#cdd6e4]',
  },
  FOLLOW_UP: {
    label: 'Follow-up',
    dotClass: 'bg-[#b45309]',
    badgeClass: 'bg-[#faf8f4] text-[#78350f] border-[#e5dcc8]',
  },
  INTERESTED: {
    label: 'Interested',
    dotClass: 'bg-[#08306e]',
    badgeClass: 'bg-[#f0f4fa] text-[#08306e] border-[#c5d2e8]',
  },
  SITE_VISIT: {
    label: 'Site Visit',
    dotClass: 'bg-[#16732d]',
    badgeClass: 'bg-[#f3f8f4] text-[#16732d] border-[#c6decb]',
  },
  CLOSED: {
    label: 'Closed',
    dotClass: 'bg-[#16732d]',
    badgeClass: 'bg-[#eef6f0] text-[#115a23] border-[#b7d6bf]',
  },
  NOT_INTERESTED: {
    label: 'Not Interested',
    dotClass: 'bg-[#9ca3af]',
    badgeClass: 'bg-[#f3f4f6] text-[#4b5563] border-[#d1d5db]',
  },
};

export function isTodayIso(isoStr: string | null | undefined): boolean {
  if (!isoStr) return false;
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function formatDisplayDateTime(isoStr: string | null | undefined): string {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return String(isoStr);
  return (
    d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) +
    ', ' +
    d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  );
}

export function toDateTimeLocalValue(
  isoStr: string | null | undefined,
  defaultTomorrowHour = 11
): string {
  const d = isoStr ? new Date(isoStr) : new Date();
  if (!isoStr || Number.isNaN(d.getTime())) {
    d.setDate(d.getDate() + 1);
    d.setHours(defaultTomorrowHour, 0, 0, 0);
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}
