import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import {
  Phone,
  PhoneCall,
  Target,
  UserCheck,
  Calendar as CalendarIcon,
  Users,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { format, startOfDay, endOfDay, addDays, subDays } from 'date-fns';
import { CONNECTED_OUTCOMES, FOLLOW_UP_STATUSES } from '@/lib/crm-status';

interface CallRow {
  id: string;
  agent_id: string;
  lead_id: string;
  outcome: string;
  duration: number | null;
  created_at: string;
}

interface LeadRow {
  id: string;
  status: string;
  assigned_to: string | null;
  follow_up_date: string | null;
  meeting_date: string | null;
  created_at: string;
}

interface TelecallerProfile {
  user_id: string;
  name: string | null;
  email: string;
  role: string;
}

interface TelecallerStatsGridProps {
  telecallers: TelecallerProfile[];
  calls: CallRow[];
  leads: LeadRow[];
}

export function TelecallerStatsGrid({ telecallers, calls, leads }: TelecallerStatsGridProps) {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  const dailyStats = useMemo(() => {
    const dayStart = startOfDay(selectedDate);
    const dayEnd = endOfDay(selectedDate);

    // Filter calls for the selected date
    const dayCalls = calls.filter((c) => {
      const ct = new Date(c.created_at);
      return ct >= dayStart && ct <= dayEnd;
    });

    return telecallers
      .filter((t) => t.role === 'telecaller')
      .map((t) => {
        const agentCalls = dayCalls.filter((c) => c.agent_id === t.user_id);
        const connectedCalls = agentCalls.filter((c) =>
          CONNECTED_OUTCOMES.includes(c.outcome as any)
        ).length;
        const calledLeadIds = new Set(agentCalls.map((call) => call.lead_id));

        // Count outcomes from today's calls
        const mqlCount = agentCalls.filter((c) => c.outcome === 'mql').length;
        const meetingsScheduled = agentCalls.filter((c) => c.outcome === 'meeting-scheduled').length;
        const followUpCount = agentCalls.filter((c) => c.outcome === 'call-again').length;

        return {
          id: t.user_id,
          name: t.name || t.email.split('@')[0],
          email: t.email,
          dialedCalls: agentCalls.length,
          connectedCalls,
          totalLeads: calledLeadIds.size,
          mqlCount,
          followUpCount,
          meetingsScheduled,
        };
      });
  }, [telecallers, calls, selectedDate]);

  const columns = [
    { key: 'name', label: 'Caller Name', icon: null },
    { key: 'dialedCalls', label: 'Dialed', icon: <Phone className="w-4 h-4" />, color: 'metric-calls' },
    { key: 'connectedCalls', label: 'Connected', icon: <PhoneCall className="w-4 h-4" />, color: 'status-converted' },
    { key: 'totalLeads', label: 'Leads', icon: <Users className="w-4 h-4" />, color: 'metric-leads' },
    { key: 'mqlCount', label: 'MQL', icon: <Target className="w-4 h-4" />, color: 'status-mql' },
    { key: 'followUpCount', label: 'Follow-up', icon: <UserCheck className="w-4 h-4" />, color: 'status-followup' },
    { key: 'meetingsScheduled', label: 'Meetings', icon: <CalendarIcon className="w-4 h-4" />, color: 'status-scheduled' },
  ];

  const isToday = format(selectedDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');

  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <div className="p-1.5 rounded-lg bg-primary/10">
              <Users className="w-4 h-4 text-primary" />
            </div>
            Daily Telecaller Performance
          </CardTitle>

          {/* Date Navigation */}
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setSelectedDate((d) => subDays(d, 1))}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="h-8 px-3 text-xs sm:text-sm font-medium gap-2">
                  <CalendarIcon className="w-3.5 h-3.5" />
                  {isToday ? 'Today' : format(selectedDate, 'dd MMM yyyy')}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => date && setSelectedDate(date)}
                  disabled={(date) => date > new Date()}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setSelectedDate((d) => addDays(d, 1))}
              disabled={isToday}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>

            {!isToday && (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs"
                onClick={() => setSelectedDate(new Date())}
              >
                Today
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {dailyStats.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <Users className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No telecallers found</p>
            <p className="text-sm">Telecallers will appear here once they sign up.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-y bg-muted/50">
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider"
                    >
                      <div className="flex items-center gap-2">
                        {col.icon && (
                          <span className={`text-[hsl(var(--${col.color}))]`}>
                            {col.icon}
                          </span>
                        )}
                        {col.label}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {dailyStats.map((stat) => {
                  const hasActivity = stat.dialedCalls > 0;
                  return (
                    <tr
                      key={stat.id}
                      className={`hover:bg-muted/30 transition-colors ${!hasActivity ? 'opacity-50' : ''}`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <span className="text-primary font-semibold text-sm">
                              {stat.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <span className="font-medium text-foreground block">
                              {stat.name}
                            </span>
                            <span className="text-xs text-muted-foreground">{stat.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-[hsl(var(--metric-calls))]">
                          {stat.dialedCalls}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-[hsl(var(--status-converted))]">
                          {stat.connectedCalls}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-[hsl(var(--metric-leads))]">
                          {stat.totalLeads}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-[hsl(var(--status-mql))]">
                          {stat.mqlCount}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-[hsl(var(--status-followup))]">
                          {stat.followUpCount}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-[hsl(var(--status-scheduled))]">
                          {stat.meetingsScheduled}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
