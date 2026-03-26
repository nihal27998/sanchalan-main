import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Lead, Agent, CallOutcome, CallRecord } from '@/types/lead';
import { mockLeads, mockAgents } from '@/data/mockData';

interface AppContextType {
  currentUser: Agent;
  setCurrentUser: (user: Agent) => void;
  leads: Lead[];
  setLeads: React.Dispatch<React.SetStateAction<Lead[]>>;
  agents: Agent[];
  activeCall: Lead | null;
  setActiveCall: (lead: Lead | null) => void;
  callStartTime: Date | null;
  setCallStartTime: (time: Date | null) => void;
  isCallModalOpen: boolean;
  setIsCallModalOpen: (open: boolean) => void;
  submitCallOutcome: (leadId: string, outcome: CallOutcome, notes: string, followUpDate?: Date, meetingDate?: Date) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<Agent>(mockAgents[0]); // Default to telecaller
  const [leads, setLeads] = useState<Lead[]>(mockLeads);
  const [agents] = useState<Agent[]>(mockAgents);
  const [activeCall, setActiveCall] = useState<Lead | null>(null);
  const [callStartTime, setCallStartTime] = useState<Date | null>(null);
  const [isCallModalOpen, setIsCallModalOpen] = useState(false);

  const submitCallOutcome = (
    leadId: string,
    outcome: CallOutcome,
    notes: string,
    followUpDate?: Date,
    meetingDate?: Date
  ) => {
    setLeads(prevLeads => 
      prevLeads.map(lead => {
        if (lead.id !== leadId) return lead;

        const duration = callStartTime 
          ? Math.floor((Date.now() - callStartTime.getTime()) / 1000) 
          : 0;

        const callRecord: CallRecord = {
          id: `call-${Date.now()}`,
          leadId,
          agentId: currentUser.id,
          agentName: currentUser.name,
          outcome,
          notes,
          duration,
          timestamp: new Date(),
          followUpDate,
          meetingDate,
        };

        let newStatus = lead.status;
        
        // Automated lead movement based on outcome
        switch (outcome) {
          case 'call-again':
            newStatus = 'follow-up';
            break;
          case 'meeting-scheduled':
            newStatus = 'scheduled';
            break;
          case 'mql':
            newStatus = 'mql';
            break;
          case 'not-interested':
          case 'invalid-number':
          case 'dnd':
            newStatus = 'lost';
            break;
          case 'converted':
            newStatus = 'converted';
            break;
        }

        return {
          ...lead,
          status: newStatus,
          callHistory: [...lead.callHistory, callRecord],
          notes: notes || lead.notes,
          followUpDate,
          meetingDate,
          lastCallAttempt: new Date(),
          updatedAt: new Date(),
        };
      })
    );

    setActiveCall(null);
    setCallStartTime(null);
    setIsCallModalOpen(false);
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        leads,
        setLeads,
        agents,
        activeCall,
        setActiveCall,
        callStartTime,
        setCallStartTime,
        isCallModalOpen,
        setIsCallModalOpen,
        submitCallOutcome,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
