import { useState, useMemo } from 'react';
import { LeadStatus } from '@/types/lead';
import { LeadCard } from '@/components/leads/LeadCard';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCrmWorkspace } from '@/hooks/useCrmWorkspace';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Search, Users, Calendar, Star, CheckCircle2, XCircle, Phone, Download, Loader2, RefreshCw } from 'lucide-react';

const tabConfig: { value: LeadStatus | 'all'; label: string; icon: React.ReactNode }[] = [
  { value: 'new', label: 'New', icon: <Phone className="w-4 h-4" /> },
  { value: 'follow-up', label: 'Follow-Up', icon: <Calendar className="w-4 h-4" /> },
  { value: 'scheduled', label: 'Scheduled', icon: <Calendar className="w-4 h-4" /> },
  { value: 'mql', label: 'MQL', icon: <Star className="w-4 h-4" /> },
  { value: 'converted', label: 'Converted', icon: <CheckCircle2 className="w-4 h-4" /> },
  { value: 'lost', label: 'Lost', icon: <XCircle className="w-4 h-4" /> },
];

export function AdminLeadsPanel() {
  const { leads, agents, loading, error, refetch } = useCrmWorkspace();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<LeadStatus | 'all'>('new');
  const [agentFilter, setAgentFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');

  // Get unique sources
  const sources = useMemo(() => {
    return [...new Set(leads.map(l => l.source))];
  }, [leads]);

  // Apply filters
  const filteredLeads = useMemo(() => {
    let result = [...leads];

    // Filter by status
    if (activeTab !== 'all') {
      result = result.filter(lead => lead.status === activeTab);
    }

    // Filter by agent
    if (agentFilter !== 'all') {
      result = result.filter(lead => lead.assignedAgentId === agentFilter);
    }

    // Filter by source
    if (sourceFilter !== 'all') {
      result = result.filter(lead => lead.source === sourceFilter);
    }

    // Filter by search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        lead =>
          lead.name.toLowerCase().includes(query) ||
          lead.company.toLowerCase().includes(query) ||
          lead.phone.includes(query) ||
          lead.email.toLowerCase().includes(query)
      );
    }

    return result;
  }, [leads, activeTab, agentFilter, sourceFilter, searchQuery]);

  // Count leads by status
  const leadCounts = useMemo(() => {
    const counts: Record<string, number> = { all: leads.length };
    leads.forEach(lead => {
      counts[lead.status] = (counts[lead.status] || 0) + 1;
    });
    return counts;
  }, [leads]);

  const handleExport = () => {
    // Create CSV content
    const headers = ['Name', 'Phone', 'Email', 'Company', 'Source', 'Status', 'Assigned Agent'];
    const csvContent = [
      headers.join(','),
      ...filteredLeads.map(lead =>
        [
          lead.name,
          lead.phone,
          lead.email,
          lead.company,
          lead.source,
          lead.status,
          lead.assignedAgent,
        ].join(',')
      ),
    ].join('\n');

    // Download
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'leads-export.csv';
    a.click();
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-muted/30">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading leads...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center bg-muted/30">
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-destructive font-medium">Failed to load leads</p>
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
      <div className="border-b bg-card px-4 sm:px-6 py-4">
        <div className="flex flex-col gap-3 mb-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-foreground">All Leads</h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Manage and track all leads across your team
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={handleExport} className="shrink-0">
              <Download className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Export</span>
            </Button>
          </div>

          {/* Search & filters - stack on mobile */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search leads..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 w-full"
              />
            </div>
            <div className="flex gap-2">
              <Select value={agentFilter} onValueChange={setAgentFilter}>
                <SelectTrigger className="w-full sm:w-36 text-xs sm:text-sm">
                  <SelectValue placeholder="All Agents" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Agents</SelectItem>
                  {agents
                    .filter(a => a.role === 'telecaller')
                    .map(agent => (
                      <SelectItem key={agent.id} value={agent.id}>
                        {agent.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              <Select value={sourceFilter} onValueChange={setSourceFilter}>
                <SelectTrigger className="w-full sm:w-36 text-xs sm:text-sm">
                  <SelectValue placeholder="All Sources" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sources</SelectItem>
                  {sources.map(source => (
                    <SelectItem key={source} value={source}>
                      {source}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Tabs - scrollable on mobile */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as LeadStatus | 'all')}>
          <TabsList className="bg-muted/50 p-1 h-auto flex-wrap gap-1">
            {tabConfig.map(tab => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 data-[state=active]:bg-background text-xs sm:text-sm"
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="ml-0.5 sm:ml-1 px-1 sm:px-1.5 py-0.5 rounded-full bg-muted text-[10px] sm:text-xs">
                  {leadCounts[tab.value] || 0}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Lead List */}
      <div className="flex-1 overflow-auto p-4 sm:p-6">
        {filteredLeads.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Users className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="font-medium text-foreground mb-1">No leads found</h3>
            <p className="text-sm text-muted-foreground">
              Try adjusting your filters
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredLeads.map(lead => (
              <LeadCard
                key={lead.id}
                lead={lead}
                onCall={(_lead) => undefined}
                showCallButton={false}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
