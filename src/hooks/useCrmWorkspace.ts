import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Agent, CallRecord, Lead } from '@/types/lead';
import type { Tables } from '@/integrations/supabase/types';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { FOLLOW_UP_STATUSES, MY_LEAD_STATUSES } from '@/lib/crm-status';

type LeadRow = Tables<'leads'>;
type CallHistoryRow = Tables<'call_history'>;
type ProfileRow = Pick<Tables<'profiles'>, 'user_id' | 'name' | 'email'>;
type RoleRow = Pick<Tables<'user_roles'>, 'user_id' | 'role'>;

interface UseCrmWorkspaceResult {
  agents: Agent[];
  calls: CallRecord[];
  currentUser: Agent | null;
  error: string | null;
  followUps: Lead[];
  leads: Lead[];
  loading: boolean;
  meetings: Lead[];
  myLeads: Lead[];
  newContacts: Lead[];
  refetch: () => Promise<void>;
}

const getDisplayName = (name: string | null | undefined, email: string | null | undefined) =>
  name?.trim() || email?.split('@')[0] || 'Unassigned';

const getAgentFallback = (userId: string | null, currentUser: Agent | null) => {
  if (!userId) return 'Unassigned';
  if (currentUser?.id === userId) return currentUser.name;
  return 'Assigned Caller';
};

const buildAgents = (
  profiles: ProfileRow[],
  roles: RoleRow[],
  authUserId: string | undefined,
  authEmail: string | undefined,
  authName: string | undefined,
  leads: LeadRow[],
  calls: CallHistoryRow[]
) => {
  const roleMap = new Map(roles.map((role) => [role.user_id, role.role]));
  const leadCountByAgent = new Map<string, number>();
  const callsCountByAgent = new Map<string, number>();
  const conversionsByAgent = new Map<string, number>();

  leads.forEach((lead) => {
    if (!lead.assigned_to) return;
    leadCountByAgent.set(lead.assigned_to, (leadCountByAgent.get(lead.assigned_to) || 0) + 1);
    if (lead.status === 'converted') {
      conversionsByAgent.set(
        lead.assigned_to,
        (conversionsByAgent.get(lead.assigned_to) || 0) + 1
      );
    }
  });

  calls.forEach((call) => {
    callsCountByAgent.set(call.agent_id, (callsCountByAgent.get(call.agent_id) || 0) + 1);
  });

  const baseAgents = profiles.map<Agent>((profile) => ({
    id: profile.user_id,
    name: getDisplayName(profile.name, profile.email),
    email: profile.email,
    role: roleMap.get(profile.user_id) === 'admin' ? 'admin' : 'telecaller',
    callsMade: callsCountByAgent.get(profile.user_id) || 0,
    conversions: conversionsByAgent.get(profile.user_id) || 0,
    leadsAssigned: leadCountByAgent.get(profile.user_id) || 0,
  }));

  if (!authUserId || baseAgents.some((agent) => agent.id === authUserId)) {
    return baseAgents;
  }

  return [
    ...baseAgents,
    {
      id: authUserId,
      name: getDisplayName(authName, authEmail),
      email: authEmail || '',
      role: (roleMap.get(authUserId) || 'telecaller') as Agent['role'],
      callsMade: callsCountByAgent.get(authUserId) || 0,
      conversions: conversionsByAgent.get(authUserId) || 0,
      leadsAssigned: leadCountByAgent.get(authUserId) || 0,
    },
  ];
};

const buildCalls = (calls: CallHistoryRow[], agentMap: Map<string, Agent>): CallRecord[] =>
  calls.map((call) => ({
    id: call.id,
    leadId: call.lead_id,
    agentId: call.agent_id,
    agentName: agentMap.get(call.agent_id)?.name || 'Caller',
    outcome: call.outcome as CallRecord['outcome'],
    notes: call.notes || '',
    duration: call.duration || 0,
    timestamp: new Date(call.created_at),
    followUpDate: call.follow_up_date ? new Date(call.follow_up_date) : undefined,
    meetingDate: call.meeting_date ? new Date(call.meeting_date) : undefined,
  }));

const buildLeads = (
  leadRows: LeadRow[],
  mappedCalls: CallRecord[],
  agentMap: Map<string, Agent>,
  currentUser: Agent | null
): Lead[] => {
  const callsByLead = new Map<string, CallRecord[]>();

  mappedCalls.forEach((call) => {
    const records = callsByLead.get(call.leadId) || [];
    records.push(call);
    callsByLead.set(call.leadId, records);
  });

  return leadRows.map((lead) => {
    const callHistory = (callsByLead.get(lead.id) || []).sort(
      (a, b) => b.timestamp.getTime() - a.timestamp.getTime()
    );
    const assignedAgent = agentMap.get(lead.assigned_to || '');

    return {
      id: lead.id,
      name: lead.name,
      phone: lead.phone,
      email: lead.email || '',
      company: lead.company_name || 'No company',
      source: lead.lead_source || 'Unknown',
      status: lead.status as Lead['status'],
      assignedAgent: assignedAgent?.name || getAgentFallback(lead.assigned_to, currentUser),
      assignedAgentId: lead.assigned_to || '',
      callHistory,
      notes: lead.notes || '',
      followUpDate: lead.follow_up_date ? new Date(lead.follow_up_date) : undefined,
      meetingDate: lead.meeting_date ? new Date(lead.meeting_date) : undefined,
      lastCallAttempt: lead.last_call_attempt ? new Date(lead.last_call_attempt) : undefined,
      createdAt: new Date(lead.created_at),
      updatedAt: new Date(lead.updated_at),
    };
  });
};

export function useCrmWorkspace(): UseCrmWorkspaceResult {
  const { user, userRole } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [currentUser, setCurrentUser] = useState<Agent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!user) {
      setLeads([]);
      setCalls([]);
      setAgents([]);
      setCurrentUser(null);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const isAdmin = userRole === 'admin';

      const leadsQuery = supabase.from('leads').select('*').order('updated_at', { ascending: false });
      const callsQuery = supabase.from('call_history').select('*').order('created_at', { ascending: false });
      const profilesQuery = supabase.from('profiles').select('user_id, name, email');
      const rolesQuery = supabase.from('user_roles').select('user_id, role');

      const scopedLeadsQuery = isAdmin ? leadsQuery : leadsQuery.eq('assigned_to', user.id);
      const scopedCallsQuery = isAdmin ? callsQuery : callsQuery.eq('agent_id', user.id);
      const scopedProfilesQuery = isAdmin ? profilesQuery : profilesQuery.eq('user_id', user.id);
      const scopedRolesQuery = isAdmin ? rolesQuery : rolesQuery.eq('user_id', user.id);

      const [leadsResult, callsResult, profilesResult, rolesResult] = await Promise.all([
        scopedLeadsQuery,
        scopedCallsQuery,
        scopedProfilesQuery,
        scopedRolesQuery,
      ]);

      if (leadsResult.error) throw leadsResult.error;
      if (callsResult.error) throw callsResult.error;
      if (profilesResult.error) throw profilesResult.error;
      if (rolesResult.error) throw rolesResult.error;

      const rawLeads = leadsResult.data || [];
      const rawCalls = callsResult.data || [];
      const rawProfiles = profilesResult.data || [];
      const rawRoles = rolesResult.data || [];

      const nextAgents = buildAgents(
        rawProfiles,
        rawRoles,
        user.id,
        user.email,
        user.user_metadata?.name,
        rawLeads,
        rawCalls
      );

      const nextCurrentUser =
        nextAgents.find((agent) => agent.id === user.id) ||
        ({
          id: user.id,
          name: getDisplayName(user.user_metadata?.name, user.email),
          email: user.email || '',
          role: (userRole || 'telecaller') as Agent['role'],
          callsMade: 0,
          conversions: 0,
          leadsAssigned: 0,
        } as Agent);

      const agentMap = new Map(nextAgents.map((agent) => [agent.id, agent]));
      const nextCalls = buildCalls(rawCalls, agentMap);
      const nextLeads = buildLeads(rawLeads, nextCalls, agentMap, nextCurrentUser);

      setAgents(nextAgents);
      setCurrentUser(nextCurrentUser);
      setCalls(nextCalls);
      setLeads(nextLeads);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load CRM data');
    } finally {
      setLoading(false);
    }
  }, [user, userRole]);

  useEffect(() => {
    void fetchData();

    if (!user) return;

    const channel = supabase
      .channel(`crm-workspace-${user.id}-${userRole || 'user'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leads' }, () => void fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'call_history' }, () => void fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => void fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_roles' }, () => void fetchData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchData, user, userRole]);

  const newContacts = useMemo(() => leads.filter((lead) => lead.status === 'new'), [leads]);
  const myLeads = useMemo(
    () => leads.filter((lead) => lead.callHistory.length > 0 && MY_LEAD_STATUSES.includes(lead.status)),
    [leads]
  );
  const followUps = useMemo(
    () => leads.filter((lead) => FOLLOW_UP_STATUSES.includes(lead.status)),
    [leads]
  );
  const meetings = useMemo(
    () => leads.filter((lead) => lead.status === 'scheduled' && lead.meetingDate),
    [leads]
  );

  return {
    agents,
    calls,
    currentUser,
    error,
    followUps,
    leads,
    loading,
    meetings,
    myLeads,
    newContacts,
    refetch: fetchData,
  };
}