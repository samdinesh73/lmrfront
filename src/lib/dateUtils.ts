import type { LeadStatus } from '@/types/crm';

export const LEAD_STATUS_META: Record<
  LeadStatus,
  { label: string; badgeClass: string }
> = {
  NEW: {
    label: 'New',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  FOLLOW_UP: {
    label: 'Follow-up',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  INTERESTED: {
    label: 'Interested',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  SITE_VISIT: {
    label: 'Site Visit',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  CLOSED: {
    label: 'Closed',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  NOT_INTERESTED: {
    label: 'Not Interested',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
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
