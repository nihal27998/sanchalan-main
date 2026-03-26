import { useState, useEffect, useCallback, useRef } from 'react';

interface UseCallDetectionOptions {
  onReturnFromCall: () => void;
}

export function useCallDetection({ onReturnFromCall }: UseCallDetectionOptions) {
  const [callStarted, setCallStarted] = useState(false);
  const [callStartTime, setCallStartTime] = useState<Date | null>(null);
  const [callDuration, setCallDuration] = useState(0);
  const [wentToDialer, setWentToDialer] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Timer
  useEffect(() => {
    if (callStarted && callStartTime) {
      timerRef.current = setInterval(() => {
        setCallDuration(Math.floor((Date.now() - callStartTime.getTime()) / 1000));
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [callStarted, callStartTime]);

  // Visibility change detection
  useEffect(() => {
    const handleVisibility = () => {
      if (callStarted && document.hidden) {
        setWentToDialer(true);
      }
      if (!document.hidden && callStarted && wentToDialer) {
        // User returned from dialer
        setCallStarted(false);
        if (timerRef.current) clearInterval(timerRef.current);
        // Freeze duration
        if (callStartTime) {
          setCallDuration(Math.floor((Date.now() - callStartTime.getTime()) / 1000));
        }
        onReturnFromCall();
        setWentToDialer(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [callStarted, wentToDialer, callStartTime, onReturnFromCall]);

  const initiateCall = useCallback((phoneNumber: string) => {
    const now = new Date();
    setCallStarted(true);
    setCallStartTime(now);
    setCallDuration(0);
    setWentToDialer(false);
    window.location.href = `tel:${phoneNumber}`;
  }, []);

  const manualCallEnd = useCallback(() => {
    setCallStarted(false);
    if (timerRef.current) clearInterval(timerRef.current);
    if (callStartTime) {
      setCallDuration(Math.floor((Date.now() - callStartTime.getTime()) / 1000));
    }
    onReturnFromCall();
    setWentToDialer(false);
  }, [callStartTime, onReturnFromCall]);

  const reset = useCallback(() => {
    setCallStarted(false);
    setCallStartTime(null);
    setCallDuration(0);
    setWentToDialer(false);
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  return {
    callStarted,
    callStartTime,
    callDuration,
    initiateCall,
    manualCallEnd,
    reset,
  };
}
