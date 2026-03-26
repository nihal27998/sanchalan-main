import { Card } from '@/components/ui/card';
import { Clock, Calendar, TrendingUp, AlertTriangle } from 'lucide-react';

interface QuickStatsProps {
  avgCallDuration: number;
  callsToday: number;
  mqlLeads: number;
  overdueFollowUps: number;
}

export function QuickStats({
  avgCallDuration,
  callsToday,
  mqlLeads,
  overdueFollowUps,
}: QuickStatsProps) {
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const stats = [
    {
      icon: <Clock className="w-5 h-5" />,
      label: 'Avg. Call Duration',
      value: formatDuration(avgCallDuration),
      color: 'metric-calls',
    },
    {
      icon: <Calendar className="w-5 h-5" />,
      label: 'Calls Today',
      value: callsToday.toString(),
      color: 'metric-meetings',
    },
    {
      icon: <TrendingUp className="w-5 h-5" />,
      label: 'MQL Leads',
      value: mqlLeads.toString(),
      color: 'status-mql',
    },
    {
      icon: <AlertTriangle className="w-5 h-5" />,
      label: 'Overdue Follow-ups',
      value: overdueFollowUps.toString(),
      color: 'destructive',
      isAlert: overdueFollowUps > 0,
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {stats.map((stat) => (
        <Card
          key={stat.label}
          className={`p-4 ${stat.isAlert ? 'border-destructive/50 bg-destructive/5' : ''}`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-xl bg-[hsl(var(--${stat.color})/0.1)]`}
            >
              <div className={`text-[hsl(var(--${stat.color}))]`}>
                {stat.icon}
              </div>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
              <p className="text-xl font-bold">{stat.value}</p>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
