import { Card, CardContent } from '@/components/ui/card';
import {
  Phone,
  Users,
  Target,
  Calendar,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';

interface MetricCardsProps {
  metrics: {
    totalCalls: number;
    totalLeads: number;
    newLeads: number;
    conversionRate: number;
    scheduledMeetings: number;
    overdueFollowUps: number;
  };
}

export function MetricCards({ metrics }: MetricCardsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <MetricCard
        title="Total Calls"
        value={metrics.totalCalls}
        icon={<Phone className="w-5 h-5" />}
        trend={{ value: 12, positive: true }}
        accentColor="metric-calls"
      />
      <MetricCard
        title="Total Numbers"
        value={metrics.totalLeads}
        icon={<Users className="w-5 h-5" />}
        subtitle={`${metrics.newLeads} new this week`}
        accentColor="metric-leads"
      />
      <MetricCard
        title="Conversion Rate"
        value={`${metrics.conversionRate}%`}
        icon={<Target className="w-5 h-5" />}
        trend={{ value: 2.1, positive: true }}
        accentColor="metric-conversions"
      />
      <MetricCard
        title="Scheduled Meetings"
        value={metrics.scheduledMeetings}
        icon={<Calendar className="w-5 h-5" />}
        subtitle={`${metrics.overdueFollowUps} overdue`}
        accentColor="metric-meetings"
      />
    </div>
  );
}

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: { value: number; positive: boolean };
  subtitle?: string;
  accentColor: string;
}

function MetricCard({
  title,
  value,
  icon,
  trend,
  subtitle,
  accentColor,
}: MetricCardProps) {
  return (
    <Card className={`relative overflow-hidden border-l-4 border-l-[hsl(var(--${accentColor}))]`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold text-foreground">{value}</p>
          </div>
          <div className={`p-2.5 rounded-xl bg-[hsl(var(--${accentColor})/0.1)]`}>
            <div className={`text-[hsl(var(--${accentColor}))]`}>{icon}</div>
          </div>
        </div>
        {trend && (
          <div className="flex items-center gap-1 mt-2 text-sm">
            {trend.positive ? (
              <TrendingUp className="w-4 h-4 text-[hsl(var(--status-converted))]" />
            ) : (
              <TrendingDown className="w-4 h-4 text-destructive" />
            )}
            <span
              className={
                trend.positive
                  ? 'text-[hsl(var(--status-converted))]'
                  : 'text-destructive'
              }
            >
              {trend.positive ? '+' : '-'}
              {trend.value}%
            </span>
            <span className="text-muted-foreground">from last week</span>
          </div>
        )}
        {subtitle && (
          <p className="text-sm text-muted-foreground mt-2">{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
}
