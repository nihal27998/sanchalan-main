import { useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format, isToday, isTomorrow, isPast } from 'date-fns';
import { Button } from '@/components/ui/button';
import { useCrmWorkspace } from '@/hooks/useCrmWorkspace';
import { Calendar, Clock, User, Building2, AlertTriangle, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';

export function MeetingsPanel() {
  const { meetings, loading, error, refetch } = useCrmWorkspace();

  const sortedMeetings = useMemo(() => {
    return [...meetings].sort((a, b) => {
        if (!a.meetingDate || !b.meetingDate) return 0;
        return a.meetingDate.getTime() - b.meetingDate.getTime();
      });
  }, [meetings]);

  const categorized = useMemo(() => {
    const overdue: typeof sortedMeetings = [];
    const today: typeof sortedMeetings = [];
    const tomorrow: typeof sortedMeetings = [];
    const upcoming: typeof sortedMeetings = [];

    sortedMeetings.forEach(meeting => {
      if (!meeting.meetingDate) return;
      
      if (isPast(meeting.meetingDate) && !isToday(meeting.meetingDate)) {
        overdue.push(meeting);
      } else if (isToday(meeting.meetingDate)) {
        today.push(meeting);
      } else if (isTomorrow(meeting.meetingDate)) {
        tomorrow.push(meeting);
      } else {
        upcoming.push(meeting);
      }
    });

    return { overdue, today, tomorrow, upcoming };
  }, [sortedMeetings]);

  const MeetingCard = ({ lead }: { lead: typeof meetings[0] }) => (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="font-semibold text-foreground">{lead.name}</h3>
            <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
              <Building2 className="w-3.5 h-3.5" />
              <span>{lead.company}</span>
            </div>
            <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
              <User className="w-3.5 h-3.5" />
              <span>{lead.assignedAgent}</span>
            </div>
          </div>
          <div className="text-right">
            {lead.meetingDate && (
              <>
                <p className="font-medium text-foreground">
                  {format(lead.meetingDate, 'MMM d, yyyy')}
                </p>
                <p className="text-sm text-muted-foreground">
                  {format(lead.meetingDate, 'h:mm a')}
                </p>
              </>
            )}
          </div>
        </div>
        {lead.notes && (
          <p className="mt-2 text-sm text-muted-foreground border-t pt-2">
            {lead.notes}
          </p>
        )}
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-muted/30">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading meetings...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center bg-muted/30">
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-destructive font-medium">Failed to load meetings</p>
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
            <h1 className="text-2xl font-bold text-foreground">Scheduled Meetings</h1>
            <p className="text-muted-foreground">
              {sortedMeetings.length} meetings scheduled
            </p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <Badge variant="outline" className="border-status-followup text-status-followup">
              <Clock className="w-3 h-3 mr-1" />
              {categorized.today.length} today
            </Badge>
            <Badge variant="outline" className="border-status-scheduled text-status-scheduled">
              <Calendar className="w-3 h-3 mr-1" />
              {categorized.upcoming.length + categorized.tomorrow.length} upcoming
            </Badge>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6 space-y-8">
        {sortedMeetings.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Calendar className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="font-medium text-foreground mb-1">No meetings scheduled</h3>
            <p className="text-sm text-muted-foreground">
              Meetings will appear here when scheduled
            </p>
          </div>
        ) : (
          <>
            {/* Overdue */}
            {categorized.overdue.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <AlertTriangle className="w-5 h-5 text-destructive" />
                  <h2 className="text-lg font-semibold text-destructive">
                    Overdue ({categorized.overdue.length})
                  </h2>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {categorized.overdue.map(lead => (
                    <MeetingCard key={lead.id} lead={lead} />
                  ))}
                </div>
              </section>
            )}

            {/* Today */}
            {categorized.today.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <Clock className="w-5 h-5 text-status-followup" />
                  <h2 className="text-lg font-semibold text-status-followup">
                    Today ({categorized.today.length})
                  </h2>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {categorized.today.map(lead => (
                    <MeetingCard key={lead.id} lead={lead} />
                  ))}
                </div>
              </section>
            )}

            {/* Tomorrow */}
            {categorized.tomorrow.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <Calendar className="w-5 h-5 text-status-scheduled" />
                  <h2 className="text-lg font-semibold">
                    Tomorrow ({categorized.tomorrow.length})
                  </h2>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {categorized.tomorrow.map(lead => (
                    <MeetingCard key={lead.id} lead={lead} />
                  ))}
                </div>
              </section>
            )}

            {/* Upcoming */}
            {categorized.upcoming.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <CheckCircle2 className="w-5 h-5 text-muted-foreground" />
                  <h2 className="text-lg font-semibold">
                    Upcoming ({categorized.upcoming.length})
                  </h2>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {categorized.upcoming.map(lead => (
                    <MeetingCard key={lead.id} lead={lead} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
