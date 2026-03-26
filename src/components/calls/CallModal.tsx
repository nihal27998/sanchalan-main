import { useState, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Lead, CallOutcome, CALL_OUTCOME_LABELS } from '@/types/lead';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import {
  Phone,
  PhoneOff,
  Clock,
  Building2,
  Calendar as CalendarIcon,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Star,
  Ban,
  RotateCcw,
} from 'lucide-react';

interface CallModalProps {
  lead: Lead;
  open: boolean;
  onClose: () => void;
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

export function CallModal({ lead, open, onClose }: CallModalProps) {
  const { callStartTime, setCallStartTime, setActiveCall, submitCallOutcome } = useApp();
  const [callActive, setCallActive] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [selectedOutcome, setSelectedOutcome] = useState<CallOutcome | null>(null);
  const [notes, setNotes] = useState('');
  const [followUpDate, setFollowUpDate] = useState<Date>();
  const [meetingDate, setMeetingDate] = useState<Date>();
  const [showOutcomeForm, setShowOutcomeForm] = useState(false);

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (callActive && callStartTime) {
      interval = setInterval(() => {
        setCallDuration(Math.floor((Date.now() - callStartTime.getTime()) / 1000));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [callActive, callStartTime]);

  const startCall = () => {
    setCallActive(true);
    setCallStartTime(new Date());
    setActiveCall(lead);
  };

  const endCall = () => {
    setCallActive(false);
    setShowOutcomeForm(true);
  };

  const handleSubmit = () => {
    if (!selectedOutcome) return;
    submitCallOutcome(lead.id, selectedOutcome, notes, followUpDate, meetingDate);
    resetForm();
    onClose();
  };

  const resetForm = () => {
    setCallActive(false);
    setCallDuration(0);
    setSelectedOutcome(null);
    setNotes('');
    setFollowUpDate(undefined);
    setMeetingDate(undefined);
    setShowOutcomeForm(false);
  };

  const handleClose = () => {
    if (showOutcomeForm) {
      // Don't close if outcome form is showing - require submission
      return;
    }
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
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5 text-accent" />
            {showOutcomeForm ? 'Submit Call Report' : 'Call Lead'}
          </DialogTitle>
          <DialogDescription>
            {lead.name} • {lead.company}
          </DialogDescription>
        </DialogHeader>

        {/* Lead Info */}
        <div className="bg-muted rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-muted-foreground" />
              <span className="font-medium">{lead.phone}</span>
            </div>
            {callActive && (
              <div className="flex items-center gap-2 text-accent font-mono font-medium">
                <span className="w-2 h-2 bg-accent rounded-full animate-pulse-soft" />
                {formatDuration(callDuration)}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Building2 className="w-4 h-4" />
            <span>{lead.company}</span>
          </div>
          {lead.notes && (
            <p className="text-sm text-muted-foreground pt-2 border-t">
              Previous notes: {lead.notes}
            </p>
          )}
        </div>

        {!showOutcomeForm ? (
          /* Call Controls */
          <div className="flex justify-center gap-4 py-4">
            {!callActive ? (
              <Button onClick={startCall} className="call-button px-8 py-6 text-lg">
                <Phone className="w-6 h-6 mr-2 animate-ring" />
                Start Call
              </Button>
            ) : (
              <Button
                onClick={endCall}
                variant="destructive"
                className="px-8 py-6 text-lg rounded-full"
              >
                <PhoneOff className="w-6 h-6 mr-2" />
                End Call
              </Button>
            )}
          </div>
        ) : (
          /* Outcome Form */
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

            {/* Follow-up Date */}
            {needsFollowUpDate && (
              <div>
                <Label className="text-sm font-medium mb-2 block">
                  Follow-up Date <span className="text-destructive">*</span>
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        'w-full justify-start text-left font-normal',
                        !followUpDate && 'text-muted-foreground'
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {followUpDate ? format(followUpDate, 'PPP') : 'Select follow-up date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={followUpDate}
                      onSelect={setFollowUpDate}
                      disabled={(date) => date < new Date()}
                      initialFocus
                      className="pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
              </div>
            )}

            {/* Meeting Date */}
            {needsMeetingDate && (
              <div>
                <Label className="text-sm font-medium mb-2 block">
                  Meeting Date & Time <span className="text-destructive">*</span>
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        'w-full justify-start text-left font-normal',
                        !meetingDate && 'text-muted-foreground'
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {meetingDate ? format(meetingDate, 'PPP') : 'Select meeting date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={meetingDate}
                      onSelect={setMeetingDate}
                      disabled={(date) => date < new Date()}
                      initialFocus
                      className="pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
              </div>
            )}

            {/* Notes */}
            <div>
              <Label className="text-sm font-medium mb-2 block">Notes / Remarks</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add call notes..."
                className="min-h-[80px]"
              />
            </div>

            {/* Call Duration */}
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span>Call Duration: {formatDuration(callDuration)}</span>
            </div>

            {/* Submit */}
            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setShowOutcomeForm(false)}
                className="flex-1"
              >
                Back
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={
                  !selectedOutcome ||
                  (needsFollowUpDate && !followUpDate) ||
                  (needsMeetingDate && !meetingDate)
                }
                className="flex-1 bg-accent hover:bg-accent/90"
              >
                Submit Report
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
