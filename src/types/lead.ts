export type LeadStatus = 
  | 'new' 
  | 'follow-up' 
  | 'scheduled' 
  | 'mql' 
  | 'converted' 
  | 'lost';

export type CallOutcome = 
  | 'call-again' 
  | 'meeting-scheduled' 
  | 'mql' 
  | 'not-interested' 
  | 'invalid-number' 
  | 'dnd' 
  | 'converted';

export interface CallRecord {
  id: string;
  leadId: string;
  agentId: string;
  agentName: string;
  outcome: CallOutcome;
  notes: string;
  duration: number; // in seconds
  timestamp: Date;
  followUpDate?: Date;
  meetingDate?: Date;
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  source: string;
  status: LeadStatus;
  assignedAgent: string;
  assignedAgentId: string;
  callHistory: CallRecord[];
  notes: string;
  followUpDate?: Date;
  meetingDate?: Date;
  lastCallAttempt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Agent {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'telecaller';
  avatar?: string;
  callsMade: number;
  conversions: number;
  leadsAssigned: number;
}

export const CALL_OUTCOME_LABELS: Record<CallOutcome, string> = {
  'call-again': 'Call Again Required',
  'meeting-scheduled': 'Meeting Scheduled',
  'mql': 'MQL (Marketing Qualified Lead)',
  'not-interested': 'Not Interested',
  'invalid-number': 'Invalid Number',
  'dnd': 'DND (Do Not Disturb)',
  'converted': 'Converted',
};

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  'new': 'New Lead',
  'follow-up': 'Follow-Up',
  'scheduled': 'Meeting Scheduled',
  'mql': 'MQL',
  'converted': 'Converted',
  'lost': 'Lost / Closed',
};
