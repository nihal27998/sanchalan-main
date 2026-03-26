import type { CallOutcome, LeadStatus } from '@/types/lead';

export const CONNECTED_OUTCOMES: CallOutcome[] = [
  'call-again',
  'meeting-scheduled',
  'mql',
  'converted',
  'not-interested',
];

export const MY_LEAD_STATUSES: LeadStatus[] = ['follow-up', 'converted', 'lost'];

export const FOLLOW_UP_STATUSES: LeadStatus[] = ['scheduled', 'mql'];

export const OUTCOME_TO_STATUS: Record<CallOutcome, LeadStatus> = {
  'call-again': 'follow-up',
  'meeting-scheduled': 'scheduled',
  mql: 'mql',
  'not-interested': 'lost',
  'invalid-number': 'lost',
  dnd: 'lost',
  converted: 'converted',
};