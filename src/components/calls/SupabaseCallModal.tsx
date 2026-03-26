import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { CallOutcome, CALL_OUTCOME_LABELS } from '@/types/lead';
import { format } from 'date-fns';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { OUTCOME_TO_STATUS } from '@/lib/crm-status';
import { cn } from '@/lib/utils';
import { useCallDetection } from '@/hooks/useCallDetection';
import {
  Phone, PhoneOff, Clock, Building2, Calendar as CalendarIcon,
  CheckCircle2, XCircle, AlertCircle, Star, Ban, RotateCcw, Loader2, PhoneCall,
} from 'lucide-react';
import { toast } from 'sonner';

interface LeadData {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  company_name?: string | null;
  notes?: string | null;
}

interface SupabaseCallModalProps {
  lead: LeadData;
  open: boolean;
  onClose: () => void;
  onCallComplete?: () => void;
}

const outcomeIcons: Record<CallOutcome, React.ReactNode> = {
  'call-again': <RotateCcw className="w-4 h-4" />,
  'meeting-scheduled': <CalendarIcon className="w-4 h-4" />,
  'mql': <Star className="w-4 h-4" />,
  'not-interested': <XCircle className="w-4 h-4" />,
  'invalid-number': <AlertCircle className="w-4 h-4" />,
  'dnd': <Ban className="w-4 h-4" />,
  'converted': <CheckCircle2 className="w-4 h-4" />,
};

const outcomeColors: Record<CallOutcome, string> = {
  'call-again': 'border-status-followup text-status-followup bg-status-followup/10',
  'meeting-scheduled': 'border-status-scheduled text-status-scheduled bg-status-scheduled/10',
  'mql': 'border-status-mql text-status-mql bg-status-mql/10',
  'not-interested': 'border-status-lost text-status-lost bg-status-lost/10',
  'invalid-number': 'border-muted-foreground text-muted-foreground bg-muted',
  'dnd': 'border-status-lost text-status-lost bg-status-lost/10',
  'converted': 'border-status-converted text-status-converted bg-status-converted/10',
};

export function SupabaseCallModal({ lead, open, onClose, onCallComplete }: SupabaseCallModalProps) {
  const { user } = useAuth();
  const [selectedOutcome, setSelectedOutcome] = useState<CallOutcome | null>(null);
  const [notes, setNotes] = useState('');
  const [followUpDate, setFollowUpDate] = useState<Date>();
  const [meetingDate, setMeetingDate] = useState<Date>();
  const [showOutcomeForm, setShowOutcomeForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showCloseWarning, setShowCloseWarning] = useState(false);

  const handleReturnFromCall = useCallback(() => {
    setShowOutcomeForm(true);
  }, []);

  const { callStarted, callDuration, initiateCall, manualCallEnd, reset } =
    useCallDetection({ onReturnFromCall: handleReturnFromCall });

  const startCall = () => {
    initiateCall(lead.phone);
  };

  const endCall = () => {
    manualCallEnd();
  };

  const handleSubmit = async () => {
    if (!selectedOutcome || !user) return;

    setSubmitting(true);
    try {
      const { error: callError } = await supabase.from('call_history').insert({
        lead_id: lead.id,
        agent_id: user.id,
        outcome: selectedOutcome,
        notes,
        duration: callDuration,
        follow_up_date: followUpDate?.toISOString() || null,
        meeting_date: meetingDate?.toISOString() || null,
      });
      if (callError) throw callError;

      const newStatus = OUTCOME_TO_STATUS[selectedOutcome];
      const updateData: Record<string, any> = {
        status: newStatus,
        last_call_attempt: new Date().toISOString(),
        notes: notes || lead.notes,
      };
      if (followUpDate) updateData.follow_up_date = followUpDate.toISOString();
      if (meetingDate) updateData.meeting_date = meetingDate.toISOString();

      const { error: leadError } = await supabase
        .from('leads')
        .update(updateData)
        .eq('id', lead.id);
      if (leadError) throw leadError;

      toast.success('Call report submitted successfully');
      resetForm();
      onClose();
      onCallComplete?.();
    } catch (error: any) {
      console.error('Error submitting call report:', error);
      toast.error('Failed to submit call report: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    reset();
    setSelectedOutcome(null);
    setNotes('');
    setFollowUpDate(undefined);
    setMeetingDate(undefined);
    setShowOutcomeForm(false);
  };

  const handleClose = () => {
    if (showOutcomeForm) {
      setShowCloseWarning(true);
      return;
    }
    resetForm();
    onClose();
  };

  const confirmClose = () => {
    setShowCloseWarning(false);
    resetForm();
    onClose();
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const needsFollowUpDate = selectedOutcome === 'call-again';
  const needsMeetingDate = selectedOutcome === 'meeting-scheduled';

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Phone className="w-5 h-5 text-accent" />
              {showOutcomeForm ? 'Submit Call Report' : 'Call Lead'}
            </DialogTitle>
            <DialogDescription>
              {lead.name} • {lead.company_name || 'No company'}
            </DialogDescription>
          </DialogHeader>

          {/* Lead info card */}
          <div className="bg-muted rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-muted-foreground" />
                <span className="font-medium">{lead.phone}</span>
              </div>
              {callStarted && (
                <div className="flex items-center gap-2 text-accent font-mono font-medium">
                  <span className="w-2 h-2 bg-accent rounded-full animate-pulse" />
                  {formatDuration(callDuration)}
                </div>
              )}
              {!callStarted && showOutcomeForm && (
                <div className="flex items-center gap-2 text-muted-foreground font-mono text-sm">
                  <Clock className="w-4 h-4" />
                  {formatDuration(callDuration)}
                </div>
              )}
            </div>
            {lead.company_name && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Building2 className="w-4 h-4" />
                <span>{lead.company_name}</span>
              </div>
            )}
          </div>

          {!showOutcomeForm ? (
            <div className="flex flex-col items-center gap-4 py-4">
              {!callStarted ? (
                <Button onClick={startCall} className="call-button px-8 py-6 text-lg">
                  <Phone className="w-6 h-6 mr-2" />
                  Start Call
                </Button>
              ) : (
                <>
                  <div className="text-center space-y-2">
                    <div className="flex items-center justify-center gap-2 text-accent font-mono text-2xl font-bold">
                      <span className="w-3 h-3 bg-accent rounded-full animate-pulse" />
                      {formatDuration(callDuration)}
                    </div>
                    <p className="text-sm text-muted-foreground">Call in progress...</p>
                  </div>
                  <Button onClick={endCall} variant="destructive" className="px-8 py-6 text-lg rounded-full">
                    <PhoneOff className="w-6 h-6 mr-2" />
                    End Call
                  </Button>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium mb-3 block">
                  Call Outcome <span className="text-destructive">*</span>
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(CALL_OUTCOME_LABELS) as CallOutcome[]).map((outcome) => (
                    <button
                      key={outcome}
                      onClick={() => setSelectedOutcome(outcome)}
                      className={cn(
                        'flex items-center gap-2 px-3 py-2.5 rounded-lg border-2 text-sm font-medium transition-all',
                        selectedOutcome === outcome
                          ? outcomeColors[outcome]
                          : 'border-border hover:border-muted-foreground/50'
                      )}
                    >
                      {outcomeIcons[outcome]}
                      <span className="text-left flex-1">{CALL_OUTCOME_LABELS[outcome]}</span>
                    </button>
                  ))}
                </div>
              </div>

              {needsFollowUpDate && (
                <div>
                  <Label className="text-sm font-medium mb-2 block">
                    Follow-up Date <span className="text-destructive">*</span>
                  </Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn('w-full justify-start text-left font-normal', !followUpDate && 'text-muted-foreground')}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {followUpDate ? format(followUpDate, 'PPP') : 'Select follow-up date'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar mode="single" selected={followUpDate} onSelect={setFollowUpDate} disabled={(date) => date < new Date()} initialFocus className="pointer-events-auto" />
                    </PopoverContent>
                  </Popover>
                </div>
              )}

              {needsMeetingDate && (
                <div>
                  <Label className="text-sm font-medium mb-2 block">
                    Meeting Date <span className="text-destructive">*</span>
                  </Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn('w-full justify-start text-left font-normal', !meetingDate && 'text-muted-foreground')}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {meetingDate ? format(meetingDate, 'PPP') : 'Select meeting date'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar mode="single" selected={meetingDate} onSelect={setMeetingDate} disabled={(date) => date < new Date()} initialFocus className="pointer-events-auto" />
                    </PopoverContent>
                  </Popover>
                </div>
              )}

              <div>
                <Label className="text-sm font-medium mb-2 block">Notes / Remarks</Label>
                <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add call notes..." className="min-h-[80px]" />
              </div>

              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span>Call Duration: {formatDuration(callDuration)}</span>
              </div>

              <div className="flex gap-3 pt-2">
                <Button variant="outline" onClick={() => setShowOutcomeForm(false)} className="flex-1">
                  Back
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={submitting || !selectedOutcome || (needsFollowUpDate && !followUpDate) || (needsMeetingDate && !meetingDate)}
                  className="flex-1 bg-accent hover:bg-accent/90"
                >
                  {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  Submit Report
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Floating "I completed the call" button - shown when call started but modal is not showing outcome form */}
      {callStarted && !showOutcomeForm && !open && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-4">
          <Button
            onClick={endCall}
            className="rounded-full px-6 py-6 shadow-lg bg-accent hover:bg-accent/90 text-accent-foreground gap-2"
            size="lg"
          >
            <PhoneCall className="w-5 h-5" />
            I completed the call
          </Button>
        </div>
      )}

      {/* Close warning */}
      <AlertDialog open={showCloseWarning} onOpenChange={setShowCloseWarning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Call report not submitted</AlertDialogTitle>
            <AlertDialogDescription>
              You haven't submitted the call report yet. Are you sure you want to close? Your notes will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continue Editing</AlertDialogCancel>
            <AlertDialogAction onClick={confirmClose} className="bg-destructive hover:bg-destructive/90">
              Discard & Close
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
