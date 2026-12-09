import React, { useState, useEffect } from 'react';
import { Play, RotateCcw, Plus, Clock, ShieldCheck } from 'lucide-react';
import { MeterTicket } from '../types';
import { ManualTimeInput } from './ManualTimeInput';
import { alarmAudio } from '../utils/alarmAudio';

interface TicketExpirationCardProps {
  ticket: MeterTicket;
  currentTime: number;
  onStartTicket: (startTs: number, expiryTs: number) => void;
  onUpdateExpiry: (expiryTs: number) => void;
  onUpdateStartTime: (startTs: number) => void;
  onExtendTicket: (additionalMinutes: number) => void;
  onClearTicket: () => void;
  onDraftTimesChange?: (startTs: number, expiryTs: number | null) => void;
}

const timestampTo12Hour = (ts: number): { hour: string; minute: string; period: 'AM' | 'PM' } => {
  const d = new Date(ts);
  let h = d.getHours();
  const period: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  const m = d.getMinutes();
  return {
    hour: h.toString(),
    minute: m.toString().padStart(2, '0'),
    period,
  };
};

const parseToTimestamp = (
  hourStr: string,
  minStr: string,
  period: 'AM' | 'PM',
  baseTs: number
): number | null => {
  if (!hourStr || hourStr.trim() === '') return null;
  let h = parseInt(hourStr, 10);
  if (isNaN(h) || h < 1 || h > 12) return null;
  const m = minStr && minStr.trim() !== '' ? parseInt(minStr, 10) : 0;
  if (isNaN(m) || m < 0 || m > 59) return null;

  if (period === 'PM' && h < 12) h += 12;
  if (period === 'AM' && h === 12) h = 0;

  const d = new Date(baseTs);
  d.setHours(h, m, 0, 0);
  return d.getTime();
};

export const TicketExpirationCard: React.FC<TicketExpirationCardProps> = ({
  ticket,
  currentTime,
  onStartTicket,
  onExtendTicket,
  onClearTicket,
  onDraftTimesChange,
}) => {
  const currentPeriod: 'AM' | 'PM' = new Date(currentTime).getHours() >= 12 ? 'PM' : 'AM';

  // 1. Expiry time inputs (starts blank)
  const [expiryHour, setExpiryHour] = useState<string>('');
  const [expiryMinute, setExpiryMinute] = useState<string>('');
  const [expiryPeriod, setExpiryPeriod] = useState<'AM' | 'PM'>(currentPeriod);

  // 2. Start time inputs (starts blank)
  const [startHour, setStartHour] = useState<string>('');
  const [startMinute, setStartMinute] = useState<string>('');
  const [startPeriod, setStartPeriod] = useState<'AM' | 'PM'>(currentPeriod);

  useEffect(() => {
    if (!ticket.isActive) {
      setExpiryHour('');
      setExpiryMinute('');
      setStartHour('');
      setStartMinute('');
    }
  }, [ticket.isActive]);

  const remainingMs = ticket.isActive ? ticket.expiresAt - currentTime : 0;
  const isExpired = ticket.isActive && remainingMs <= 0;
  const overtimeMs = isExpired ? Math.abs(remainingMs) : 0;

  const formatCountdown = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) {
      return `${hours}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`;
    }
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const formatClock = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  // Compute start timestamp
  const computedStartTs = startHour
    ? parseToTimestamp(startHour, startMinute, startPeriod, currentTime) ?? currentTime
    : currentTime;

  // Compute expiry timestamp
  const rawExpiryTs = expiryHour
    ? parseToTimestamp(expiryHour, expiryMinute, expiryPeriod, computedStartTs)
    : null;

  const effectiveExpiryTs = rawExpiryTs
    ? rawExpiryTs <= computedStartTs
      ? rawExpiryTs + 24 * 60 * 60 * 1000
      : rawExpiryTs
    : null;

  useEffect(() => {
    if (!ticket.isActive && onDraftTimesChange) {
      onDraftTimesChange(computedStartTs, effectiveExpiryTs);
    }
  }, [computedStartTs, effectiveExpiryTs, ticket.isActive, onDraftTimesChange]);

  const handleStart = () => {
    if (!effectiveExpiryTs) return;
    try {
      alarmAudio.initContext();
      alarmAudio.startKeepAlive();
    } catch {
      // ignore
    }
    onStartTicket(computedStartTs, effectiveExpiryTs);
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-black/60 backdrop-blur-xl p-4 sm:p-5 shadow-2xl shadow-black/80 space-y-4">
      {ticket.isActive ? (
        /* ACTIVE TIMER VIEW - CLEAN & BOLD */
        <div className="space-y-4">
          <div className="text-center py-2">
            <span className="text-xs font-bold tracking-wider uppercase text-neutral-400">
              {isExpired ? 'Ticket Expired' : 'Time Remaining'}
            </span>
            <div
              className={`text-5xl sm:text-6xl font-mono font-black tracking-tight my-2 drop-shadow-md ${
                isExpired ? 'text-red-400 animate-pulse' : 'text-emerald-400'
              }`}
            >
              {isExpired ? `+${formatCountdown(overtimeMs)}` : formatCountdown(remainingMs)}
            </div>
            <div className="text-xs sm:text-sm text-neutral-400 flex items-center justify-center gap-3">
              <span>
                Expires: <strong className="text-white">{formatClock(ticket.expiresAt)}</strong>
              </span>
              <span>•</span>
              <span>
                Started: <strong className="text-neutral-300">{formatClock(ticket.startTime)}</strong>
              </span>
            </div>

            {/* Lock Screen Protection Indicator */}
            <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/40 border border-emerald-500/30 text-[11px] text-emerald-300 font-medium">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <ShieldCheck className="h-3 w-3 text-emerald-400" />
              <span>Lock-Screen Audio Protected (Keeps Alarm Awake)</span>
            </div>
          </div>

          {/* Quick Extend Buttons */}
          <div className="flex items-center justify-center gap-2 pt-1">
            <span className="text-xs text-neutral-400 mr-1">Add:</span>
            {[15, 30, 60].map((mins) => (
              <button
                key={mins}
                type="button"
                id={`extend-${mins}m-btn`}
                onClick={() => onExtendTicket(mins)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-black/50 hover:bg-black/75 text-neutral-200 text-xs font-semibold border border-white/10 transition active:scale-95 backdrop-blur-md"
              >
                <Plus className="h-3 w-3 text-amber-400" />
                {mins >= 60 ? '1 hr' : `${mins}m`}
              </button>
            ))}
          </div>

          {/* End Parking Button */}
          <button
            type="button"
            id="end-ticket-btn"
            onClick={onClearTicket}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-black/50 hover:bg-red-950/40 hover:text-red-300 border border-white/10 py-2.5 text-xs font-semibold text-neutral-300 transition backdrop-blur-md"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            End Parking Timer
          </button>
        </div>
      ) : (
        /* INACTIVE - SIMPLE SETUP VIEW */
        <div className="space-y-3">
          <div className="flex items-center gap-2 pb-1 border-b border-white/10">
            <Clock className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
              Set Parking Times
            </h2>
          </div>

          {/* 1. Ticket Start Time */}
          <ManualTimeInput
            idPrefix="ticket-start"
            label="Ticket Start Time"
            hour={startHour}
            minute={startMinute}
            period={startPeriod}
            onChangeHour={setStartHour}
            onChangeMinute={setStartMinute}
            onChangePeriod={setStartPeriod}
            onClear={() => {
              setStartHour('');
              setStartMinute('');
            }}
          />

          {/* 2. Ticket Expire Time */}
          <ManualTimeInput
            idPrefix="ticket-expiry"
            label="Ticket Expire Time"
            hour={expiryHour}
            minute={expiryMinute}
            period={expiryPeriod}
            onChangeHour={setExpiryHour}
            onChangeMinute={setExpiryMinute}
            onChangePeriod={setExpiryPeriod}
            onClear={() => {
              setExpiryHour('');
              setExpiryMinute('');
            }}
            badge={effectiveExpiryTs ? formatClock(effectiveExpiryTs) : undefined}
          />

          {/* Start Timer Button */}
          <button
            type="button"
            id="start-ticket-btn"
            onClick={handleStart}
            disabled={!effectiveExpiryTs}
            className={`w-full flex items-center justify-center gap-2 rounded-xl py-3 px-4 font-bold text-sm transition active:scale-95 ${
              effectiveExpiryTs
                ? 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-lg shadow-emerald-950/40 cursor-pointer font-black'
                : 'bg-black/40 text-neutral-500 border border-white/10 cursor-not-allowed'
            }`}
          >
            <Play className="h-4 w-4 fill-current" />
            <span>{effectiveExpiryTs ? 'Start Timer' : 'Enter Expiration Time'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
