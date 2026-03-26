import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Phone, Building2, Mail, Search, User, RefreshCw, Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { SupabaseCallModal } from '@/components/calls/SupabaseCallModal';

interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  company_name: string | null;
  lead_source: string | null;
  status: string;
  created_at: string;
}

export function NewContactsPanel() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [filteredLeads, setFilteredLeads] = useState<Lead[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [callModalOpen, setCallModalOpen] = useState(false);
  const { user } = useAuth();

  const fetchLeads = async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('leads')
        .select('*')
        .eq('assigned_to', user.id)
        .eq('status', 'new')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setLeads(data || []);
      setFilteredLeads(data || []);
    } catch (error: any) {
      console.error('Error fetching leads:', error);
      toast.error('Failed to load contacts');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`new-contacts-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leads' }, () => {
        fetchLeads();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  useEffect(() => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      setFilteredLeads(
        leads.filter(
          lead =>
            lead.name.toLowerCase().includes(query) ||
            lead.phone.includes(query) ||
            lead.company_name?.toLowerCase().includes(query)
        )
      );
    } else {
      setFilteredLeads(leads);
    }
  }, [searchQuery, leads]);

  const handleCall = (lead: Lead) => {
    setSelectedLead(lead);
    setCallModalOpen(true);
  };

  const handleCallComplete = () => {
    fetchLeads();
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-title">New Contacts</h1>
            <p className="page-subtitle">
              Fresh leads assigned to you by admin
            </p>
          </div>
          <Button 
            variant="outline" 
            onClick={fetchLeads} 
            disabled={isLoading}
            className="gap-2 hover:bg-primary/5 hover:text-primary hover:border-primary/30 transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        <div className="relative mt-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, phone, or company..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-11 bg-background/50 focus:bg-background transition-colors"
          />
        </div>
      </div>

      {/* Content */}
      <div className="content-area">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground">Loading contacts...</p>
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <User className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1">No New Contacts</h3>
            <p className="text-muted-foreground text-sm max-w-sm">
              {searchQuery
                ? 'No contacts match your search criteria'
                : 'No new contacts have been assigned to you yet'}
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredLeads.map((lead, index) => (
                <Card 
                  key={lead.id} 
                  className="card-interactive animate-slide-up group"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <CardContent className="p-5">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
                          <span className="text-primary font-semibold">
                            {lead.name.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-foreground">{lead.name}</h3>
                          {lead.company_name && (
                            <p className="text-xs text-muted-foreground">{lead.company_name}</p>
                          )}
                        </div>
                      </div>
                      <Badge className="status-new">
                        <Sparkles className="w-3 h-3 mr-1" />
                        New
                      </Badge>
                    </div>

                    {/* Details */}
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center gap-2 text-sm">
                        <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center">
                          <Phone className="w-3.5 h-3.5 text-muted-foreground" />
                        </div>
                        <span className="text-foreground">{lead.phone}</span>
                      </div>
                      
                      {lead.email && (
                        <div className="flex items-center gap-2 text-sm">
                          <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center">
                            <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                          </div>
                          <span className="text-muted-foreground truncate">{lead.email}</span>
                        </div>
                      )}

                      {lead.lead_source && (
                        <Badge variant="outline" className="text-xs mt-2">
                          {lead.lead_source}
                        </Badge>
                      )}
                    </div>

                    {/* Action */}
                    <Button
                      onClick={() => handleCall(lead)}
                      className="w-full call-button"
                      size="sm"
                    >
                      <Phone className="w-4 h-4 mr-2" />
                      Call Now
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Footer Stats */}
            <div className="text-center text-sm text-muted-foreground mt-6 pt-4 border-t">
              Showing {filteredLeads.length} of {leads.length} contacts
            </div>
          </>
        )}
      </div>
      {selectedLead && (
        <SupabaseCallModal
          lead={selectedLead}
          open={callModalOpen}
          onClose={() => setCallModalOpen(false)}
          onCallComplete={handleCallComplete}
        />
      )}
    </div>
  );
}
