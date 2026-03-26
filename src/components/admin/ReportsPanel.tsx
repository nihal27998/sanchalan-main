import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { FileText, Download, Calendar as CalendarIcon, BarChart3, Users, Phone, Target } from 'lucide-react';

const reportTypes = [
  {
    id: 'leads',
    title: 'Lead Report',
    description: 'Export all lead data with status and history',
    icon: Users,
    color: 'text-metric-leads bg-metric-leads/10',
  },
  {
    id: 'performance',
    title: 'Performance Report',
    description: 'Agent performance metrics and conversions',
    icon: Target,
    color: 'text-metric-conversions bg-metric-conversions/10',
  },
  {
    id: 'calls',
    title: 'Call Activity Report',
    description: 'Detailed call logs and duration metrics',
    icon: Phone,
    color: 'text-metric-calls bg-metric-calls/10',
  },
  {
    id: 'funnel',
    title: 'Funnel Report',
    description: 'Lead funnel analysis and conversion rates',
    icon: BarChart3,
    color: 'text-metric-meetings bg-metric-meetings/10',
  },
];

export function ReportsPanel() {
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();

  const handleExport = (reportType: string) => {
    // Simulate export
    const fileName = `${reportType}-report-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    console.log(`Exporting ${fileName}`);
    
    // Create dummy CSV
    const content = `Report Type: ${reportType}\nExported: ${format(new Date(), 'PPP')}\n\nThis is a placeholder export.`;
    const blob = new Blob([content], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b bg-card px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Reports</h1>
            <p className="text-muted-foreground">
              Export and download operational reports
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'justify-start text-left font-normal w-40',
                    !startDate && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {startDate ? format(startDate, 'PP') : 'Start date'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={startDate}
                  onSelect={setStartDate}
                  initialFocus
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
            <span className="text-muted-foreground">to</span>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'justify-start text-left font-normal w-40',
                    !endDate && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {endDate ? format(endDate, 'PP') : 'End date'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={endDate}
                  onSelect={setEndDate}
                  disabled={(date) => (startDate ? date < startDate : false)}
                  initialFocus
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {reportTypes.map((report) => (
            <Card key={report.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn('p-3 rounded-lg', report.color)}>
                      <report.icon className="w-6 h-6" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{report.title}</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        {report.description}
                      </p>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => handleExport(report.id)}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Export CSV
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => handleExport(report.id)}
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    Export Excel
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Stats */}
        <div className="mt-8">
          <h2 className="text-lg font-semibold mb-4">Recent Exports</h2>
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col items-center justify-center h-32 text-center">
                <FileText className="w-10 h-10 text-muted-foreground mb-3" />
                <p className="text-muted-foreground">
                  Your export history will appear here
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
