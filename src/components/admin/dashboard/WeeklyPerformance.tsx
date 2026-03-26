import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Phone,
  PhoneCall,
  Target,
  UserCheck,
  Calendar as CalendarIcon,
  Users,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { format, startOfWeek, endOfWeek, addWeeks, subWeeks, eachDayOfInterval, startOfDay, endOfDay, isAfter } from 'date-fns';
import { CONNECTED_OUTCOMES } from '@/lib/crm-status';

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

interface WeeklyPerformanceProps {
  telecallers: TelecallerProfile[];
  calls: CallRow[];
  leads: LeadRow[];
}

export function WeeklyPerformance({ telecallers, calls, leads }: WeeklyPerformanceProps) {
  const [weekOffset, setWeekOffset] = useState(0);

  const weekStart = startOfWeek(addWeeks(new Date(), weekOffset), { weekStartsOn: 1 });
  const weekEnd = endOfWeek(addWeeks(new Date(), weekOffset), { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

  const isCurrentWeek = weekOffset === 0;

  const weeklyData = useMemo(() => {
    const wStart = startOfDay(weekStart);
    const wEnd = endOfDay(weekEnd);

    const weekCalls = calls.filter((c) => {
      const ct = new Date(c.created_at);
      return ct >= wStart && ct <= wEnd;
    });

    return telecallers
      .filter((t) => t.role === 'telecaller')
      .map((t) => {
        const agentWeekCalls = weekCalls.filter((c) => c.agent_id === t.user_id);

        // Per-day breakdown
        const dailyBreakdown = days.map((day) => {
          const ds = startOfDay(day);
          const de = endOfDay(day);
          const dayCalls = agentWeekCalls.filter((c) => {
            const ct = new Date(c.created_at);
            return ct >= ds && ct <= de;
          });
          return {
            date: day,
            dialed: dayCalls.length,
            connected: dayCalls.filter((c) => CONNECTED_OUTCOMES.includes(c.outcome as any)).length,
          };
        });

        const totalDialed = agentWeekCalls.length;
        const totalConnected = agentWeekCalls.filter((c) => CONNECTED_OUTCOMES.includes(c.outcome as any)).length;
        const totalLeads = new Set(agentWeekCalls.map((c) => c.lead_id)).size;
        const mqlCount = agentWeekCalls.filter((c) => c.outcome === 'mql').length;
        const meetings = agentWeekCalls.filter((c) => c.outcome === 'meeting-scheduled').length;

        return {
          id: t.user_id,
          name: t.name || t.email.split('@')[0],
          email: t.email,
          dailyBreakdown,
          totalDialed,
          totalConnected,
          totalLeads,
          mqlCount,
          meetings,
        };
      });
  }, [telecallers, calls, weekStart, weekEnd, days]);

  const maxDialed = Math.max(...weeklyData.flatMap((t) => t.dailyBreakdown.map((d) => d.dialed)), 1);

  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <div className="p-1.5 rounded-lg bg-accent/10">
              <TrendingUp className="w-4 h-4 text-accent" />
            </div>
            Weekly Performance Tracker
          </CardTitle>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setWeekOffset((w) => w - 1)}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>

            <Button variant="outline" className="h-8 px-3 text-xs sm:text-sm font-medium gap-2">
              <CalendarIcon className="w-3.5 h-3.5" />
              {format(weekStart, 'dd MMM')} – {format(weekEnd, 'dd MMM yyyy')}
            </Button>

            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setWeekOffset((w) => w + 1)}
              disabled={isCurrentWeek}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>

            {!isCurrentWeek && (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs"
                onClick={() => setWeekOffset(0)}
              >
                This Week
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {weeklyData.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <Users className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No telecallers found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-y bg-muted/50">
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider sticky left-0 bg-muted/50">
                    Caller
                  </th>
                  {days.map((day) => {
                    const isToday = format(day, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
                    const isFuture = isAfter(startOfDay(day), startOfDay(new Date()));
                    return (
                      <th
                        key={day.toISOString()}
                        className={`px-3 py-3 text-center text-xs font-medium uppercase tracking-wider min-w-[70px] ${
                          isToday
                            ? 'text-primary bg-primary/5'
                            : isFuture
                            ? 'text-muted-foreground/40'
                            : 'text-muted-foreground'
                        }`}
                      >
                        <div>{format(day, 'EEE')}</div>
                        <div className="text-[10px] font-normal">{format(day, 'dd/MM')}</div>
                      </th>
                    );
                  })}
                  <th className="px-3 py-3 text-center text-xs font-semibold text-foreground uppercase tracking-wider bg-muted/80 min-w-[60px]">
                    Total
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wider min-w-[50px]">
                    MQL
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wider min-w-[60px]">
                    Meets
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {weeklyData.map((stat) => {
                  const hasActivity = stat.totalDialed > 0;
                  return (
                    <tr
                      key={stat.id}
                      className={`hover:bg-muted/30 transition-colors ${!hasActivity ? 'opacity-50' : ''}`}
                    >
                      <td className="px-4 py-3 sticky left-0 bg-card">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <span className="text-primary font-semibold text-xs">
                              {stat.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <span className="font-medium text-foreground text-sm block truncate max-w-[120px]">
                              {stat.name}
                            </span>
                          </div>
                        </div>
                      </td>
                      {stat.dailyBreakdown.map((day, i) => {
                        const isFuture = isAfter(startOfDay(days[i]), startOfDay(new Date()));
                        const isToday = format(days[i], 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
                        const barHeight = maxDialed > 0 ? (day.dialed / maxDialed) * 100 : 0;
                        return (
                          <td
                            key={i}
                            className={`px-3 py-3 text-center ${isToday ? 'bg-primary/5' : ''} ${isFuture ? 'opacity-30' : ''}`}
                          >
                            {day.dialed > 0 ? (
                              <div className="flex flex-col items-center gap-1">
                                <div className="w-8 h-10 flex items-end justify-center">
                                  <div
                                    className="w-5 rounded-t bg-primary/70 relative"
                                    style={{ height: `${Math.max(barHeight, 10)}%` }}
                                  >
                                    {day.connected > 0 && (
                                      <div
                                        className="absolute bottom-0 left-0 right-0 rounded-t bg-[hsl(var(--status-converted))]"
                                        style={{ height: `${(day.connected / day.dialed) * 100}%` }}
                                      />
                                    )}
                                  </div>
                                </div>
                                <span className="text-xs font-semibold text-foreground">{day.dialed}</span>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground/40">–</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="px-3 py-3 text-center bg-muted/30">
                        <div className="flex flex-col items-center">
                          <span className="font-bold text-sm text-foreground">{stat.totalDialed}</span>
                          <span className="text-[10px] text-[hsl(var(--status-converted))]">
                            {stat.totalConnected} conn
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className="font-semibold text-sm text-[hsl(var(--status-mql))]">
                          {stat.mqlCount}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className="font-semibold text-sm text-[hsl(var(--status-scheduled))]">
                          {stat.meetings}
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
