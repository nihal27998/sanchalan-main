import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useCrmWorkspace } from '@/hooks/useCrmWorkspace';
import { FOLLOW_UP_STATUSES } from '@/lib/crm-status';
import { Phone, Target, Calendar, TrendingUp, Award, Loader2, RefreshCw } from 'lucide-react';

export function MyStatsPanel() {
  const { leads, calls, loading, error, refetch } = useCrmWorkspace();

  const stats = useMemo(() => {
    const calledContacts = leads.filter((lead) => lead.callHistory.length > 0).length;
    const conversions = leads.filter((lead) => lead.status === 'converted').length;
    const scheduledMeetings = leads.filter((lead) => lead.status === 'scheduled').length;
    const mqlLeads = leads.filter((lead) => lead.status === 'mql').length;
    const followUps = leads.filter((lead) => FOLLOW_UP_STATUSES.includes(lead.status)).length;
    const conversionRate = calledContacts > 0
      ? ((conversions / calledContacts) * 100).toFixed(1)
      : '0';

    const avgDuration = calls.length > 0
      ? Math.round(calls.reduce((sum, call) => sum + call.duration, 0) / calls.length)
      : 0;

    return {
      totalLeads: conversions,
      totalCalls: calls.length,
      conversions,
      scheduledMeetings,
      mqlLeads,
      followUps,
      calledContacts,
      conversionRate,
      avgDuration,
    };
  }, [calls, leads]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const statCards = [
    {
      title: 'Total Calls Made',
      value: stats.totalCalls,
      icon: Phone,
      color: 'metric-card-calls',
      iconColor: 'text-metric-calls',
    },
    {
      title: 'Conversion Rate',
      value: `${stats.conversionRate}%`,
      icon: Target,
      color: 'metric-card-conversions',
      iconColor: 'text-metric-conversions',
    },
    {
      title: 'Scheduled Meetings',
      value: stats.scheduledMeetings,
      icon: Calendar,
      color: 'metric-card-meetings',
      iconColor: 'text-metric-meetings',
    },
    {
      title: 'MQL Leads',
      value: stats.mqlLeads,
      icon: TrendingUp,
      color: 'metric-card-leads',
      iconColor: 'text-metric-leads',
    },
  ];

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-muted/30">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading your performance...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center bg-muted/30">
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-destructive font-medium">Failed to load your stats</p>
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
            <h1 className="text-2xl font-bold text-foreground">My Performance</h1>
            <p className="text-muted-foreground">
              Your calling statistics and metrics
            </p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="flex-1 overflow-auto p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map((stat) => (
            <Card key={stat.title} className={`metric-card ${stat.color}`}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <stat.icon className={`w-5 h-5 ${stat.iconColor}`} />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Additional Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                  Leads
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalLeads}</div>
              <p className="text-sm text-muted-foreground mt-1">
                  {stats.calledContacts} contacts called in total
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Avg. Call Duration
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatDuration(stats.avgDuration)}</div>
              <p className="text-sm text-muted-foreground mt-1">
                Per connected call
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                  Follow-Ups
              </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold text-status-followup">{stats.followUps}</div>
              <p className="text-sm text-muted-foreground mt-1">
                  Meeting Scheduled + MQL contacts
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Achievement Badge */}
        {stats.conversions >= 5 && (
          <div className="mt-8 bg-gradient-to-r from-status-converted/20 to-status-mql/20 border border-status-converted/30 rounded-xl p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-status-converted/20 flex items-center justify-center">
              <Award className="w-6 h-6 text-status-converted" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Top Performer!</h3>
              <p className="text-sm text-muted-foreground">
                You've achieved {stats.conversions} conversions. Keep up the great work!
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
