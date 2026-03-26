import { Lead, LeadStatus } from '@/types/lead';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Phone, Building2, Globe, Clock, User, ChevronRight, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface LeadCardProps {
  lead: Lead;
  onCall: (lead: Lead) => void;
  onSelect?: (lead: Lead) => void;
  showCallButton?: boolean;
}

const statusStyles: Record<LeadStatus, string> = {
  new: 'status-new',
  'follow-up': 'status-followup',
  scheduled: 'status-scheduled',
  mql: 'status-mql',
  converted: 'status-converted',
  lost: 'status-lost',
};

const statusLabels: Record<LeadStatus, string> = {
  new: 'New',
  'follow-up': 'Follow-Up',
  scheduled: 'Scheduled',
  mql: 'MQL',
  converted: 'Converted',
  lost: 'Lost',
};

export function LeadCard({ lead, onCall, onSelect, showCallButton = true }: LeadCardProps) {
  return (
    <div
      className="card-interactive group"
      onClick={() => onSelect?.(lead)}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center flex-shrink-0">
              <span className="text-primary font-semibold text-sm">
                {lead.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-foreground truncate">{lead.name}</h3>
              <p className="text-sm text-muted-foreground truncate">{lead.company}</p>
            </div>
            <span className={cn('status-badge ml-auto flex-shrink-0 text-[10px] sm:text-xs', statusStyles[lead.status])}>
              {statusLabels[lead.status]}
            </span>
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <div className="w-6 h-6 rounded-md bg-muted flex items-center justify-center flex-shrink-0">
                <Phone className="w-3 h-3" />
              </div>
              <span className="truncate">{lead.phone}</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <div className="w-6 h-6 rounded-md bg-muted flex items-center justify-center flex-shrink-0">
                <Globe className="w-3 h-3" />
              </div>
              <span className="truncate">{lead.source}</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <div className="w-6 h-6 rounded-md bg-muted flex items-center justify-center flex-shrink-0">
                <User className="w-3 h-3" />
              </div>
              <span className="truncate">{lead.assignedAgent}</span>
            </div>
            {lead.lastCallAttempt && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <div className="w-6 h-6 rounded-md bg-muted flex items-center justify-center flex-shrink-0">
                  <Clock className="w-3 h-3" />
                </div>
                <span className="truncate text-xs">{format(lead.lastCallAttempt, 'MMM d, h:mm a')}</span>
              </div>
            )}
          </div>

          {/* Notes */}
          {lead.notes && (
            <div className="mt-3 flex items-start gap-2 text-sm text-muted-foreground bg-muted/50 rounded-lg p-2.5">
              <MessageSquare className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
              <p className="line-clamp-1">{lead.notes}</p>
            </div>
          )}

          {/* Follow-up date */}
          {lead.followUpDate && (
            <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[hsl(var(--status-followup))] bg-[hsl(var(--status-followup)/0.1)] px-2.5 py-1.5 rounded-full">
              <Clock className="w-3 h-3" />
              <span>Follow-up: {format(lead.followUpDate, 'MMM d, h:mm a')}</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex sm:flex-col items-center sm:items-end gap-3">
          {showCallButton && (
            <Button
              onClick={(e) => {
                e.stopPropagation();
                onCall(lead);
              }}
              className="call-button px-5 py-2 w-full sm:w-auto"
            >
              <Phone className="w-4 h-4 mr-2" />
              Call
            </Button>
          )}
          <button className="hidden sm:block p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-all opacity-0 group-hover:opacity-100">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
