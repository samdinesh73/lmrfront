'use client';

import React, { useCallback, useEffect, useState } from 'react';
import type {
  AdminKpis,
  Lead,
  TelecallerAgent,
  TelecallerKpis,
  User,
} from '@/types/crm';
import {
  fetchAgents,
  fetchLeads,
  fetchMe,
  getStoredToken,
  setStoredToken,
} from '@/lib/api';
import { LoginView } from '@/components/LoginView';
import { Header } from '@/components/Header';
import { AdminDashboard } from '@/components/AdminDashboard';
import { TelecallerWorkspace } from '@/components/TelecallerWorkspace';
import { useToast } from '@/components/ToastProvider';

const EMPTY_ADMIN_KPIS: AdminKpis = {
  totalLeads: 0,
  unassignedLeads: 0,
  dueToday: 0,
  siteVisits: 0,
  closedDeals: 0,
};

const EMPTY_TC_KPIS: TelecallerKpis = {
  dueToday: 0,
  newLeads: 0,
  callsToday: 0,
  totalAssigned: 0,
};

export default function HomePage() {
  const { showToast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [leads, setLeads] = useState<Lead[]>([]);
  const [agents, setAgents] = useState<TelecallerAgent[]>([]);
  const [adminKpis, setAdminKpis] = useState<AdminKpis>(EMPTY_ADMIN_KPIS);
  const [tcKpis, setTcKpis] = useState<TelecallerKpis>(EMPTY_TC_KPIS);

  const loadWorkspaceData = useCallback(
    async (activeUser: User) => {
      setRefreshing(true);
      try {
        if (activeUser.role === 'ADMIN') {
          const [leadsRes, agentsRes] = await Promise.all([
            fetchLeads(),
            fetchAgents(),
          ]);
          setLeads(leadsRes.leads);
          setAdminKpis(leadsRes.kpis as AdminKpis);
          setAgents(agentsRes.agents);
        } else {
          const leadsRes = await fetchLeads();
          setLeads(leadsRes.leads);
          setTcKpis(leadsRes.kpis as TelecallerKpis);
        }
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Failed to load CRM data.',
          'error'
        );
      } finally {
        setRefreshing(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    async function restoreSession() {
      const token = getStoredToken();
      if (!token) {
        setAuthChecking(false);
        return;
      }

      try {
        const { user: verifiedUser } = await fetchMe();
        setUser(verifiedUser);
        await loadWorkspaceData(verifiedUser);
      } catch {
        setStoredToken(null);
        setUser(null);
      } finally {
        setAuthChecking(false);
      }
    }
    restoreSession();
  }, [loadWorkspaceData]);

  async function handleLoginSuccess(token: string, loggedInUser: User) {
    setStoredToken(token);
    setUser(loggedInUser);
    await loadWorkspaceData(loggedInUser);
    showToast(`Welcome back, ${loggedInUser.name}!`, 'success');
  }

  function handleLogout() {
    setStoredToken(null);
    setUser(null);
    setLeads([]);
    setAgents([]);
    showToast('Signed out cleanly.', 'info');
  }

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-slate-500">
            Loading LMR Property Developers CRM...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView onSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        user={user}
        onLogout={handleLogout}
        onRefresh={() => loadWorkspaceData(user)}
        refreshing={refreshing}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {user.role === 'ADMIN' ? (
          <AdminDashboard
            leads={leads}
            agents={agents}
            kpis={adminKpis}
            onRefresh={() => loadWorkspaceData(user)}
          />
        ) : (
          <TelecallerWorkspace
            user={user}
            leads={leads}
            kpis={tcKpis}
            onRefresh={() => loadWorkspaceData(user)}
          />
        )}
      </main>
    </div>
  );
}
