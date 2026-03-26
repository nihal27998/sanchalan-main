import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { CONNECTED_OUTCOMES, FOLLOW_UP_STATUSES } from '@/lib/crm-status';

interface TelecallerProfile {
  user_id: string;
  name: string | null;
  email: string;
  role: string;
}

interface LeadRow {
  id: string;
  status: string;
  assigned_to: string | null;
  follow_up_date: string | null;
  meeting_date: string | null;
  created_at: string;
}

interface CallRow {
  id: string;
  agent_id: string;
  lead_id: string;
  outcome: string;
  duration: number | null;
  created_at: string;
}

export interface TelecallerStat {
  id: string;
  name: string;
  email: string;
  role: string;
  dialedCalls: number;
  connectedCalls: number;
  totalLeads: number;
  mqlCount: number;
  followUpCount: number;
  meetingsScheduled: number;
}

export interface DashboardMetrics {
  totalCalls: number;
  callsToday: number;
  avgCallDuration: number;
  totalLeads: number;
  newLeads: number;
  followUpLeads: number;
  scheduledMeetings: number;
  mqlLeads: number;
  convertedLeads: number;
  lostLeads: number;
  conversionRate: number;
  overdueFollowUps: number;
}

export interface CallTrendDay {
  day: string;
  calls: number;
  connected: number;
}

export function useAdminDashboard() {
  const [telecallers, setTelecallers] = useState<TelecallerProfile[]>([]);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [calls, setCalls] = useState<CallRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch all profiles with roles (admin can see all)
      const { data: profiles, error: pErr } = await supabase
        .from('profiles')
        .select('user_id, name, email');

      if (pErr) throw pErr;

      const { data: roles, error: rErr } = await supabase
        .from('user_roles')
        .select('user_id, role');

      if (rErr) throw rErr;

      // Merge profiles with roles
      const merged: TelecallerProfile[] = (profiles || []).map((p) => {
        const role = roles?.find((r) => r.user_id === p.user_id);
        return { ...p, role: role?.role || 'telecaller' };
      });
      setTelecallers(merged);

      // Fetch all leads
      const { data: leadsData, error: lErr } = await supabase
        .from('leads')
        .select('id, status, assigned_to, follow_up_date, meeting_date, created_at');

      if (lErr) throw lErr;
      setLeads(leadsData || []);

      // Fetch all call history
      const { data: callsData, error: cErr } = await supabase
        .from('call_history')
        .select('id, agent_id, lead_id, outcome, duration, created_at');

      if (cErr) throw cErr;
      setCalls(callsData || []);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    // Subscribe to realtime changes on leads and call_history
    const channel = supabase
      .channel('admin-dashboard')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leads' }, () => fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'call_history' }, () => fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => fetchData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const telecallerStats: TelecallerStat[] = useMemo(() => {
    return telecallers
      .filter((t) => t.role === 'telecaller')
      .map((t) => {
        const agentLeads = leads.filter((l) => l.assigned_to === t.user_id);
        const agentCalls = calls.filter((c) => c.agent_id === t.user_id);
        const connectedCalls = agentCalls.filter((c) => CONNECTED_OUTCOMES.includes(c.outcome as any)).length;
        const calledLeadIds = new Set(agentCalls.map((call) => call.lead_id));

        return {
          id: t.user_id,
          name: t.name || t.email.split('@')[0],
          email: t.email,
          role: t.role,
          dialedCalls: agentCalls.length,
          connectedCalls,
          totalLeads: calledLeadIds.size,
          mqlCount: agentLeads.filter((l) => l.status === 'mql').length,
          followUpCount: agentLeads.filter((l) => FOLLOW_UP_STATUSES.includes(l.status as any)).length,
          meetingsScheduled: agentLeads.filter((l) => l.status === 'scheduled').length,
        };
      });
  }, [telecallers, leads, calls]);

  const metrics: DashboardMetrics = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const callsToday = calls.filter((c) => new Date(c.created_at) >= today).length;
    const totalDuration = calls.reduce((sum, c) => sum + (c.duration || 0), 0);
    const avgCallDuration = calls.length > 0 ? Math.round(totalDuration / calls.length) : 0;

    const newLeads = leads.filter((l) => l.status === 'new').length;
    const followUpLeads = leads.filter((l) => l.status === 'follow-up').length;
    const scheduledMeetings = leads.filter((l) => l.status === 'scheduled').length;
    const mqlLeads = leads.filter((l) => l.status === 'mql').length;
    const convertedLeads = leads.filter((l) => l.status === 'converted').length;
    const lostLeads = leads.filter((l) => l.status === 'lost').length;
    const totalLeads = leads.length;
    const conversionRate = totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 1000) / 10 : 0;

    const now = new Date();
    const overdueFollowUps = leads.filter(
      (l) =>
        (l.status === 'scheduled' || l.status === 'mql') &&
        ((l.meeting_date && new Date(l.meeting_date) < now) ||
          (l.follow_up_date && new Date(l.follow_up_date) < now))
    ).length;

    return {
      totalCalls: calls.length,
      callsToday,
      avgCallDuration,
      totalLeads,
      newLeads,
      followUpLeads,
      scheduledMeetings,
      mqlLeads,
      convertedLeads,
      lostLeads,
      conversionRate,
      overdueFollowUps,
    };
  }, [leads, calls]);

  const callTrendData: CallTrendDay[] = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const now = new Date();
    const result: CallTrendDay[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dayStart = new Date(d);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(d);
      dayEnd.setHours(23, 59, 59, 999);

      const dayCalls = calls.filter((c) => {
        const ct = new Date(c.created_at);
        return ct >= dayStart && ct <= dayEnd;
      });

      const connected = dayCalls.filter((c) => CONNECTED_OUTCOMES.includes(c.outcome as any)).length;

      result.push({
        day: days[d.getDay()],
        calls: dayCalls.length,
        connected,
      });
    }
    return result;
  }, [calls]);

  const leadDistribution = useMemo(
    () => [
      { name: 'New', value: metrics.newLeads, color: 'hsl(217, 91%, 60%)' },
      { name: 'Follow-Up', value: metrics.followUpLeads, color: 'hsl(38, 92%, 50%)' },
      { name: 'Scheduled', value: metrics.scheduledMeetings, color: 'hsl(262, 83%, 58%)' },
      { name: 'MQL', value: metrics.mqlLeads, color: 'hsl(174, 62%, 40%)' },
      { name: 'Converted', value: metrics.convertedLeads, color: 'hsl(142, 71%, 45%)' },
      { name: 'Lost', value: metrics.lostLeads, color: 'hsl(0, 84%, 60%)' },
    ],
    [metrics]
  );

  return {
    loading,
    error,
    telecallerStats,
    metrics,
    callTrendData,
    leadDistribution,
    allTelecallers: telecallers,
    allCalls: calls,
    allLeads: leads,
    refetch: fetchData,
  };
}
