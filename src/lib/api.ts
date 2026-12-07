import type {
  AdminKpis,
  Lead,
  LeadStatus,
  TelecallerAgent,
  TelecallerKpis,
  User,
} from '@/types/crm';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const TOKEN_STORAGE_KEY = 'lmr_crm_token_v1';

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errorMessage = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) errorMessage = data.error;
    } catch {
      // ignore non-json error bodies
    }
    throw new Error(errorMessage);
  }

  return res.json() as Promise<T>;
}

export async function loginRequest(
  email: string,
  password: string
): Promise<{ token: string; user: User }> {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function fetchMe(): Promise<{ user: User }> {
  return apiRequest('/auth/me');
}

export async function fetchAgents(): Promise<{ agents: TelecallerAgent[] }> {
  return apiRequest('/agents');
}

export async function createAgent(payload: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<{ agent: TelecallerAgent }> {
  return apiRequest('/agents', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function toggleAgentActive(
  agentId: number,
  isActive: boolean
): Promise<{ agent: TelecallerAgent }> {
  return apiRequest(`/agents/${agentId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
}

export async function fetchLeads(params?: {
  search?: string;
  status?: string;
  assignedTo?: string;
}): Promise<{ leads: Lead[]; kpis: AdminKpis | TelecallerKpis }> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set('search', params.search);
  if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
  if (params?.assignedTo && params.assignedTo !== 'ALL') {
    qs.set('assignedTo', params.assignedTo);
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest(`/leads${suffix}`);
}

export async function fetchLeadById(leadId: number): Promise<{ lead: Lead }> {
  return apiRequest(`/leads/${leadId}`);
}

export async function createLead(payload: {
  name: string;
  phone: string;
  email?: string;
  propertyInterest?: string;
  budget?: string;
  location?: string;
  source?: string;
  assignedToId?: number | null;
}): Promise<{ lead: Lead }> {
  return apiRequest('/leads', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function importLeadsCSVFile(
  file: File,
  autoDistribute: boolean
): Promise<{ importedCount: number; autoDistributed: boolean }> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('autoDistribute', String(autoDistribute));

  return apiRequest('/leads/import-csv', {
    method: 'POST',
    body: formData,
  });
}

export async function seedDemoLeads(
  autoDistribute: boolean
): Promise<{ importedCount: number }> {
  return apiRequest('/leads/seed-demo', {
    method: 'POST',
    body: JSON.stringify({ autoDistribute }),
  });
}

export async function assignSingleLead(
  leadId: number,
  assignedToId: number | null
): Promise<{ lead: Lead }> {
  return apiRequest(`/leads/${leadId}/assign`, {
    method: 'PATCH',
    body: JSON.stringify({ assignedToId }),
  });
}

export async function bulkAssignLeads(
  leadIds: number[],
  assignedToId: number | null
): Promise<{ updatedCount: number }> {
  return apiRequest('/leads/bulk-assign', {
    method: 'PATCH',
    body: JSON.stringify({ leadIds, assignedToId }),
  });
}

export async function bulkDeleteLeads(
  leadIds: number[]
): Promise<{ deletedCount: number }> {
  return apiRequest('/leads/bulk', {
    method: 'DELETE',
    body: JSON.stringify({ leadIds }),
  });
}

export async function logLeadCall(
  leadId: number,
  payload: {
    status: LeadStatus;
    nextFollowUp?: string | null;
    note: string;
    duration?: string;
  }
): Promise<{ lead: Lead }> {
  return apiRequest(`/leads/${leadId}/calls`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function downloadCompleteCsvReport(): Promise<void> {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE}/leads/export-csv`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!res.ok) {
    throw new Error('Failed to export complete CRM CSV report.');
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `LMR_Property_Developers_Complete_CRM_${dateStamp}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function getRecordingStreamUrl(callLogId: number): string {
  const token = getStoredToken();
  const qs = token ? `?token=${encodeURIComponent(token)}` : '';
  return `${API_BASE}/leads/calls/${callLogId}/recording${qs}`;
}

export async function fetchStorageSettings(): Promise<{
  recordingsDir: string;
  resolvedPath: string;
}> {
  return apiRequest('/leads/storage-settings');
}

export async function updateStorageSettings(recordingsDir: string): Promise<{
  recordingsDir: string;
  resolvedPath: string;
}> {
  return apiRequest('/leads/storage-settings', {
    method: 'PUT',
    body: JSON.stringify({ recordingsDir }),
  });
}
