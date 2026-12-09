import React, { useEffect } from 'react';
import { Bell, BellOff, Volume2, Clock, Minus, Plus } from 'lucide-react';
import { ReminderSettings, AlarmConfig, MeterTicket, AlarmSoundType } from '../types';
import { alarmAudio } from '../utils/alarmAudio';

interface ReminderTimerCardProps {
  reminder: ReminderSettings;
  ticket: MeterTicket;
  currentTime: number;
  alarmConfig: AlarmConfig;
  parkingStartTime?: number | null;
  parkingExpiryTime?: number | null;
  onUpdateReminder: (updates: Partial<ReminderSettings>) => void;
  onUpdateAlarmConfig: (updates: Partial<AlarmConfig>) => void;
  onTestAlarm: () => void;
  isTestingAlarm: boolean;
}

const SOUND_OPTIONS: { id: AlarmSoundType; name: string; tag: string }[] = [
  { id: 'urgent', name: 'Urgent Beep', tag: 'Fast' },
  { id: 'radar', name: 'Sonar Radar', tag: 'Sweep' },
  { id: 'digital', name: 'Digital Watch', tag: 'Retro' },
  { id: 'chime', name: 'Gentle Chime', tag: 'Melodic' },
  { id: 'siren', name: 'Siren Horn', tag: 'Loud' },
  { id: 'bell', name: 'Service Bell', tag: 'Clear' },
];

export const ReminderTimerCard: React.FC<ReminderTimerCardProps> = ({
  reminder,
  ticket,
  currentTime,
  alarmConfig,
  parkingStartTime,
  parkingExpiryTime,
  onUpdateReminder,
  onUpdateAlarmConfig,
  onTestAlarm,
  isTestingAlarm,
}) => {
  // Ticket Starts At and Ticket Expires At from Set Parking Times (or active ticket)
  const baseStart = ticket.isActive
    ? ticket.startTime
    : (parkingStartTime ?? currentTime);

  const isExplicitExpiry = ticket.isActive || Boolean(parkingExpiryTime);

  let rawExpiry = ticket.isActive
    ? ticket.expiresAt
    : (parkingExpiryTime ?? (baseStart + 45 * 60 * 1000));

  // If expiry is set to or before start, treat as rolling over next day
  if (rawExpiry <= baseStart) {
    rawExpiry += 24 * 60 * 60 * 1000;
  }
  const baseExpiry = rawExpiry;

  // Duration span between start time and end time in minutes
  const totalSpanMinutes = Math.max(2, Math.round((baseExpiry - baseStart) / 60000));

  // The scroll back alarm must ONLY be strictly in between Start Time and End Time:
  // - Minimum scroll-back: 1 minute before End Time (never at or after End Time)
  // - Maximum scroll-back: totalSpanMinutes - 1 minute (never at or before Start Time)
  const minScrollMinutes = 1;
  const maxScrollMinutes = Math.max(1, totalSpanMinutes - 1);

  // Minutes before expiry to alert (strictly clamped between Start Time and End Time)
  const scrollBackMinutes = Math.max(
    minScrollMinutes,
    Math.min(maxScrollMinutes, reminder.minutesBeforeExpiry ?? Math.min(15, maxScrollMinutes))
  );

  // Automatically sync state if stored reminder minutes were outside the start/end bounds
  useEffect(() => {
    if (reminder.minutesBeforeExpiry && (reminder.minutesBeforeExpiry > maxScrollMinutes || reminder.minutesBeforeExpiry < minScrollMinutes)) {
      onUpdateReminder({
        minutesBeforeExpiry: Math.max(minScrollMinutes, Math.min(maxScrollMinutes, reminder.minutesBeforeExpiry)),
      });
    }
  }, [maxScrollMinutes, minScrollMinutes, reminder.minutesBeforeExpiry, onUpdateReminder]);

  // Computed alarm timestamp: baseExpiry - scrollBackMinutes * 60 * 1000
  // Guaranteed: baseStart < alarmTriggerTimestamp < baseExpiry
  const alarmTriggerTimestamp = baseExpiry - scrollBackMinutes * 60 * 1000;
  const remainingMsUntilAlarm = alarmTriggerTimestamp - currentTime;
  const isAlarmPassed = ticket.isActive && remainingMsUntilAlarm <= 0;

  const formatClock = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const formatCountdown = (ms: number) => {
    if (ms <= 0) return 'Alarm Due';
    const totalSecs = Math.floor(ms / 1000);
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    if (hrs > 0) {
      return `${hrs}h ${mins}m ${secs.toString().padStart(2, '0')}s`;
    }
    return `${mins}m ${secs.toString().padStart(2, '0')}s`;
  };

  const handleSelectMinutes = (m: number) => {
    // Strictly clamp within (start time, end time) bounds
    const clamped = Math.max(minScrollMinutes, Math.min(maxScrollMinutes, m));
    onUpdateReminder({
      minutesBeforeExpiry: clamped,
      mode: 'before_expiry',
      hasTriggered: false,
    });
  };

  // Slider value: leftmost (1) = 1 min after start time; rightmost (maxScrollMinutes) = 1 min before end time
  const sliderVal = Math.max(1, Math.min(maxScrollMinutes, totalSpanMinutes - scrollBackMinutes));

  // Quick preset pills filtered strictly within start and end time
  const PRESET_OPTIONS = [5, 10, 15, 20, 30, 45, 60];
  const validPresets = PRESET_OPTIONS.filter((m) => m <= maxScrollMinutes);
  const displayPresets = validPresets.length > 0
    ? validPresets.slice(0, 5)
    : [Math.max(1, Math.floor(totalSpanMinutes / 2))];

  return (
    <div
      id="walk-back-alarm-card"
      className="rounded-2xl border border-white/10 bg-black/60 backdrop-blur-xl p-4 shadow-2xl shadow-black/80 space-y-3.5"
    >
      {/* Header and Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {reminder.isEnabled ? (
            <Bell className="h-4 w-4 text-amber-400" />
          ) : (
            <BellOff className="h-4 w-4 text-neutral-500" />
          )}
          <span className="text-xs font-bold uppercase tracking-wider text-neutral-200">
            Walk-Back Alarm
          </span>
        </div>

        <button
          type="button"
          id="toggle-reminder-alarm-btn"
          onClick={() => onUpdateReminder({ isEnabled: !reminder.isEnabled, hasTriggered: false })}
          className={`px-3 py-1 rounded-full text-xs font-bold transition active:scale-95 ${
            reminder.isEnabled
              ? 'bg-amber-400 text-black font-black'
              : 'bg-black/50 text-neutral-400 border border-white/10'
          }`}
        >
          {reminder.isEnabled ? 'Alarm ON' : 'Alarm OFF'}
        </button>
      </div>

      {reminder.isEnabled && (
        <div className="pt-2 border-t border-white/10 space-y-3">
          {/* Header Row: "Alert me before ticket expires" + steppers */}
          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-300 font-semibold">
              Alert me before ticket expires:
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                id="decrement-scroll-minute"
                onClick={() => handleSelectMinutes(scrollBackMinutes - 1)}
                disabled={scrollBackMinutes <= minScrollMinutes}
                className={`h-7 w-7 rounded-lg bg-black/50 text-neutral-300 border border-white/10 flex items-center justify-center transition active:scale-95 backdrop-blur-sm ${
                  scrollBackMinutes <= minScrollMinutes
                    ? 'opacity-30 cursor-not-allowed'
                    : 'hover:bg-black/75 hover:text-white'
                }`}
                title="1 min closer to expiry"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono font-bold text-amber-400 min-w-[54px] text-center text-xs px-1">
                -{scrollBackMinutes}m
              </span>
              <button
                type="button"
                id="increment-scroll-minute"
                onClick={() => handleSelectMinutes(scrollBackMinutes + 1)}
                disabled={scrollBackMinutes >= maxScrollMinutes}
                className={`h-7 w-7 rounded-lg bg-black/50 text-neutral-300 border border-white/10 flex items-center justify-center transition active:scale-95 backdrop-blur-sm ${
                  scrollBackMinutes >= maxScrollMinutes
                    ? 'opacity-30 cursor-not-allowed'
                    : 'hover:bg-black/75 hover:text-white'
                }`}
                title="1 min earlier alert"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Real-time Alarm Readout Box */}
          <div className="rounded-xl bg-black/55 border border-amber-400/40 p-3 flex items-center justify-between shadow-inner backdrop-blur-sm">
            <div className="space-y-0.5">
              <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider block">
                Alarm Will Ring At:
              </span>
              <div className="text-xl sm:text-2xl font-mono font-bold text-amber-300 flex items-center gap-2">
                <Clock className="h-5 w-5 text-amber-400 shrink-0" />
                <span>{formatClock(alarmTriggerTimestamp)}</span>
              </div>
              <p className="text-[11px] text-neutral-400">
                <strong className="text-amber-400 font-semibold">{scrollBackMinutes} min</strong> walk-back before ticket expires at {formatClock(baseExpiry)}
              </p>
            </div>

            {ticket.isActive && (
              <div className="text-right pl-2">
                <span className="text-[10px] text-neutral-400 uppercase tracking-wider block">
                  Rings In
                </span>
                <span
                  className={`text-sm sm:text-base font-mono font-bold ${
                    isAlarmPassed ? 'text-red-400 animate-pulse' : 'text-emerald-400'
                  }`}
                >
                  {formatCountdown(remainingMsUntilAlarm)}
                </span>
              </div>
            )}
          </div>

          {/* Interactive Start-to-End Timeline Scroll-Back Slider */}
          <div className="space-y-1.5 pt-1">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] text-neutral-400">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-neutral-200">Scroll back from ticket expiration:</span>
                <span className="text-[10px] text-neutral-500 font-normal">(only between start and end time)</span>
              </div>
              <span className="self-start sm:self-auto font-mono font-bold text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded border border-amber-400/30">
                Rings: {formatClock(alarmTriggerTimestamp)} (-{scrollBackMinutes}m)
              </span>
            </div>

            {/* Timeline Endpoints: Ticket Start Time and Ticket Expire Time bounding the slider */}
            <div className="flex justify-between items-center text-xs pt-1 px-0.5">
              <div className="text-left">
                <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 block">
                  Ticket Start Time
                </span>
                <span className="font-mono font-bold text-neutral-200 text-xs sm:text-sm">
                  {formatClock(baseStart)}
                </span>
              </div>

              <div className="text-center px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-[10px] font-mono text-amber-300">
                Alarm: {formatClock(alarmTriggerTimestamp)}
              </div>

              <div className="text-right">
                <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 block">
                  Ticket Expire Time
                </span>
                <span className="font-mono font-bold text-neutral-200 text-xs sm:text-sm">
                  {formatClock(baseExpiry)}
                  {!isExplicitExpiry && (
                    <span className="text-[10px] text-neutral-500 block font-normal">(est.)</span>
                  )}
                </span>
              </div>
            </div>

            {/* Range Slider positioned strictly between Start and End */}
            <div className="relative pt-1 pb-1">
              <input
                type="range"
                id="walk-back-scroll-slider"
                min={1}
                max={maxScrollMinutes}
                step={1}
                value={sliderVal}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  const mins = Math.max(minScrollMinutes, Math.min(maxScrollMinutes, totalSpanMinutes - val));
                  handleSelectMinutes(mins);
                }}
                className="w-full h-3 bg-black/60 border border-white/10 rounded-lg appearance-none cursor-pointer accent-amber-400 backdrop-blur-sm"
                aria-label="Scroll back alarm time slider"
              />
            </div>
          </div>

          {/* Quick preset minute pills (filtered strictly within start and end time) */}
          <div className="flex items-center justify-between gap-1.5 pt-1">
            {displayPresets.map((m) => (
              <button
                key={m}
                type="button"
                id={`preset-${m}m`}
                onClick={() => handleSelectMinutes(m)}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg border transition active:scale-95 ${
                  scrollBackMinutes === m
                    ? 'bg-amber-400 text-black border-amber-300 font-black shadow-sm'
                    : 'bg-black/50 text-neutral-300 border border-white/10 hover:bg-black/75 backdrop-blur-sm'
                }`}
              >
                {m}m
              </button>
            ))}
          </div>

          {/* Test Sound button & Alarm Sound Selection */}
          <div className="pt-2 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-300">
                Alarm Sound:
              </span>
              <button
                type="button"
                id="test-alarm-sound-btn"
                onClick={onTestAlarm}
                className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg border transition active:scale-95 ${
                  isTestingAlarm
                    ? 'bg-red-600 text-white border-red-500 animate-pulse font-bold'
                    : 'bg-black/50 text-neutral-200 border border-white/10 hover:text-white hover:bg-black/75 backdrop-blur-sm'
                }`}
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>{isTestingAlarm ? 'Stop Test' : 'Test Alarm Sound'}</span>
              </button>
            </div>

            {/* Sound choices right under Test Alarm Sound button */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {SOUND_OPTIONS.map((snd) => {
                const isSelected = alarmConfig.soundType === snd.id;
                return (
                  <button
                    key={snd.id}
                    type="button"
                    id={`sound-choice-${snd.id}`}
                    onClick={() => {
                      onUpdateAlarmConfig({ soundType: snd.id });
                      alarmAudio.playSoundPattern(snd.id, alarmConfig.volume ?? 0.85);
                    }}
                    className={`flex items-center justify-between px-2.5 py-1.5 text-xs rounded-lg border transition text-left active:scale-95 ${
                      isSelected
                        ? 'bg-amber-400/20 border-amber-400 text-amber-300 font-bold shadow-sm'
                        : 'bg-black/55 border border-white/10 text-neutral-300 hover:border-white/25 hover:text-white backdrop-blur-sm'
                    }`}
                  >
                    <span className="truncate">{snd.name}</span>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded font-mono uppercase tracking-wider ml-1 shrink-0 ${
                        isSelected
                          ? 'bg-amber-400 text-black font-black'
                          : 'bg-black/60 text-neutral-400 border border-white/10'
                      }`}
                    >
                      {snd.tag}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
