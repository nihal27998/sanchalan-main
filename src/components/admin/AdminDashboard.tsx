import { useState } from 'react';
import { useAdminDashboard } from '@/hooks/useAdminDashboard';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

import { TelecallerStatsGrid } from './dashboard/TelecallerStatsGrid';
import { MetricCards } from './dashboard/MetricCards';
import { ChartsSection } from './dashboard/ChartsSection';
import { QuickStats } from './dashboard/QuickStats';
import { WeeklyPerformance } from './dashboard/WeeklyPerformance';

export function AdminDashboard() {
  const [timeFilter, setTimeFilter] = useState('7d');
  const { loading, error, telecallerStats, metrics, callTrendData, leadDistribution, refetch, allTelecallers, allCalls, allLeads } =
    useAdminDashboard();

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-muted/30">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center bg-muted/30">
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-destructive font-medium">Failed to load dashboard</p>
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button variant="outline" onClick={refetch}>
            <RefreshCw className="w-4 h-4 mr-2" /> Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-muted/30">
      {/* Header */}
      <div className="border-b bg-card px-4 sm:px-6 py-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-foreground">Dashboard</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Real-time overview of your telecalling operations
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Button variant="ghost" size="icon" onClick={refetch} title="Refresh">
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Select value={timeFilter} onValueChange={setTimeFilter}>
              <SelectTrigger className="w-32 sm:w-36 bg-background text-xs sm:text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="7d">Last 7 Days</SelectItem>
                <SelectItem value="30d">Last 30 Days</SelectItem>
                <SelectItem value="custom">Custom Range</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Dashboard Content */}
      <div className="flex-1 overflow-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
        <section>
          <TelecallerStatsGrid telecallers={allTelecallers} calls={allCalls} leads={allLeads} />
        </section>

        <section>
          <WeeklyPerformance telecallers={allTelecallers} calls={allCalls} leads={allLeads} />
        </section>

        <MetricCards metrics={metrics} />

        <ChartsSection
          callTrendData={callTrendData}
          leadDistribution={leadDistribution}
        />

        <QuickStats
          avgCallDuration={metrics.avgCallDuration}
          callsToday={metrics.callsToday}
          mqlLeads={metrics.mqlLeads}
          overdueFollowUps={metrics.overdueFollowUps}
        />
      </div>
    </div>
  );
}
