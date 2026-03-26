import { useMemo, useState } from 'react';
import { useCrmWorkspace } from '@/hooks/useCrmWorkspace';
import { Lead, LeadStatus, LEAD_STATUS_LABELS } from '@/types/lead';
import { LeadCard } from '@/components/leads/LeadCard';
import { SupabaseCallModal } from '@/components/calls/SupabaseCallModal';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, RotateCcw, Users, CheckCircle2, XCircle, Loader2, RefreshCw } from 'lucide-react';

const tabConfig: { value: LeadStatus | 'all'; label: string; icon: React.ReactNode }[] = [
  { value: 'all', label: 'All', icon: <Users className="w-4 h-4" /> },
  { value: 'follow-up', label: 'Call Again', icon: <RotateCcw className="w-4 h-4" /> },
  { value: 'converted', label: 'Converted', icon: <CheckCircle2 className="w-4 h-4" /> },
  { value: 'lost', label: 'Lost', icon: <XCircle className="w-4 h-4" /> },
];

export function TelecallerPanel() {
  const { myLeads, loading, error, refetch } = useCrmWorkspace();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<LeadStatus | 'all'>('all');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [callModalOpen, setCallModalOpen] = useState(false);

  // Apply filters
  const filteredLeads = useMemo(() => {
    let result = myLeads;

    // Filter by status
    if (activeTab !== 'all') {
      result = result.filter(lead => lead.status === activeTab);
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
  }, [myLeads, activeTab, searchQuery]);

  // Count leads by status
  const leadCounts = useMemo(() => {
    const counts: Record<string, number> = { all: myLeads.length };
    myLeads.forEach(lead => {
      counts[lead.status] = (counts[lead.status] || 0) + 1;
    });
    return counts;
  }, [myLeads]);

  const handleCall = (lead: Lead) => {
    setSelectedLead(lead);
    setCallModalOpen(true);
  };

  const handleSelectLead = (lead: Lead) => {
    setSelectedLead(lead);
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-muted/30">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading your called contacts...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center bg-muted/30">
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-destructive font-medium">Failed to load your leads</p>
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
      <div className="page-header">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="page-title text-xl sm:text-2xl">My Leads</h1>
            <p className="page-subtitle text-xs sm:text-sm">
              {myLeads.length} called contacts currently owned by you
            </p>
          </div>
          <div className="relative w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search leads..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-full sm:w-64 h-10 bg-background/50 focus:bg-background transition-colors"
            />
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as LeadStatus | 'all')}>
          <TabsList className="bg-muted/50 p-1 h-auto flex-wrap gap-1">
            {tabConfig.map(tab => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-lg text-xs sm:text-sm"
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-muted/80 text-[10px] font-semibold min-w-[20px] text-center">
                  {leadCounts[tab.value] || 0}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Lead List */}
      <div className="content-area">
        {filteredLeads.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Users className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="font-semibold text-foreground mb-1">No leads found</h3>
            <p className="text-sm text-muted-foreground max-w-sm">
              {searchQuery
                ? 'Try adjusting your search criteria'
                : `No ${activeTab !== 'all' ? LEAD_STATUS_LABELS[activeTab] : 'called'} leads found`}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredLeads.map((lead, index) => (
              <div 
                key={lead.id} 
                className="animate-slide-up"
                style={{ animationDelay: `${index * 30}ms` }}
              >
                <LeadCard
                  lead={lead}
                  onCall={handleCall}
                  onSelect={handleSelectLead}
                />
              </div>
            ))}
          </div>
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
