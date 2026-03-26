import { useMemo, useState } from 'react';
import { useCrmWorkspace } from '@/hooks/useCrmWorkspace';
import { LeadCard } from '@/components/leads/LeadCard';
import { SupabaseCallModal } from '@/components/calls/SupabaseCallModal';
import { Lead } from '@/types/lead';
import { isFuture, isPast, isToday } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, AlertTriangle, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';

export function FollowUpPanel() {
  const { followUps, loading, error, refetch } = useCrmWorkspace();
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [callModalOpen, setCallModalOpen] = useState(false);

  const followUpLeads = useMemo(
    () =>
      [...followUps].sort((a, b) => {
        const aDate = a.meetingDate || a.followUpDate;
        const bDate = b.meetingDate || b.followUpDate;

        if (!aDate && !bDate) return b.updatedAt.getTime() - a.updatedAt.getTime();
        if (!aDate) return 1;
        if (!bDate) return -1;

        return aDate.getTime() - bDate.getTime();
      }),
    [followUps]
  );

  const categorized = useMemo(() => {
    const overdue: Lead[] = [];
    const today: Lead[] = [];
    const upcoming: Lead[] = [];
    const unscheduled: Lead[] = [];

    followUpLeads.forEach((lead) => {
      const nextActionDate = lead.meetingDate || lead.followUpDate;

      if (!nextActionDate) {
        unscheduled.push(lead);
        return;
      }
      
      if (isToday(nextActionDate)) {
        today.push(lead);
      } else if (isPast(nextActionDate)) {
        overdue.push(lead);
      } else if (isFuture(nextActionDate)) {
        upcoming.push(lead);
      }
    });

    return { overdue, today, upcoming, unscheduled };
  }, [followUpLeads]);

  const handleCall = (lead: Lead) => {
    setSelectedLead(lead);
    setCallModalOpen(true);
  };

  const Section = ({
    title,
    leads,
    icon,
    variant,
  }: {
    title: string;
    leads: Lead[];
    icon: React.ReactNode;
    variant: 'overdue' | 'today' | 'upcoming';
  }) => {
    if (leads.length === 0) return null;

    const variantStyles = {
      overdue: 'bg-destructive/10 border-destructive/30 text-destructive',
      today: 'bg-status-followup/10 border-status-followup/30 text-status-followup',
      upcoming: 'bg-muted border-border text-muted-foreground',
    };

    return (
      <div className="mb-8">
        <div
          className={`flex items-center gap-2 px-3 py-2 rounded-lg border mb-4 ${variantStyles[variant]}`}
        >
          {icon}
          <span className="font-medium">{title}</span>
          <span className="ml-auto text-sm font-medium">{leads.length} contacts</span>
        </div>
        <div className="space-y-3">
          {leads.map((lead) => (
            <LeadCard key={lead.id} lead={lead} onCall={handleCall} />
          ))}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-muted/30">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading follow-ups...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center bg-muted/30">
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-destructive font-medium">Failed to load follow-ups</p>
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button variant="outline" onClick={() => void refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" /> Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b bg-card px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Follow-Ups</h1>
            <p className="text-muted-foreground">
              {followUpLeads.length} MQL and scheduled contacts to track
            </p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-4 h-4" />
              <span>{categorized.overdue.length} overdue</span>
            </div>
            <div className="flex items-center gap-2 text-status-followup">
              <Clock className="w-4 h-4" />
              <span>{categorized.today.length} today</span>
            </div>
          </div>
        </div>
      </div>

      {/* Follow-up List */}
      <div className="flex-1 overflow-auto p-6">
        {followUpLeads.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <CheckCircle2 className="w-8 h-8 text-status-converted" />
            </div>
            <h3 className="font-medium text-foreground mb-1">All caught up!</h3>
            <p className="text-sm text-muted-foreground">
              No pending follow-ups scheduled
            </p>
          </div>
        ) : (
          <>
            <Section
              title="Overdue"
              leads={categorized.overdue}
              icon={<AlertTriangle className="w-4 h-4" />}
              variant="overdue"
            />
            <Section
              title="Today"
              leads={categorized.today}
              icon={<Clock className="w-4 h-4" />}
              variant="today"
            />
            <Section
              title="Upcoming"
              leads={categorized.upcoming}
              icon={<Calendar className="w-4 h-4" />}
              variant="upcoming"
            />
            <Section
              title="Needs Scheduling"
              leads={categorized.unscheduled}
              icon={<CheckCircle2 className="w-4 h-4" />}
              variant="upcoming"
            />
          </>
        )}
      </div>

      {/* Call Modal */}
      {selectedLead && (
        <SupabaseCallModal
          lead={selectedLead}
          open={callModalOpen}
          onClose={() => setCallModalOpen(false)}
          onCallComplete={() => void refetch()}
        />
      )}
    </div>
  );
}
