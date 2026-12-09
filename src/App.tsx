import React, { useState, useEffect, useRef } from 'react';
import { HeaderNav } from './components/HeaderNav';
import { VipLockScreen } from './components/VipLockScreen';
import { TicketExpirationCard } from './components/TicketExpirationCard';
import { ReminderTimerCard } from './components/ReminderTimerCard';
import { ActiveAlarmModal } from './components/ActiveAlarmModal';
import { ExportModal } from './components/ExportModal';
import { MeterTicket, ReminderSettings, AlarmConfig } from './types';
import { alarmAudio } from './utils/alarmAudio';
import nightHighwayImg from './assets/images/night_highway_lights_1788449573242.jpg';

const DEFAULT_TICKET: MeterTicket = {
  id: 'ticket-default',
  startTime: Date.now(),
  expiresAt: Date.now() + 45 * 60 * 1000,
  totalDurationMinutes: 45,
  spotNumber: '',
  zone: '',
  notes: '',
  cost: '',
  isActive: false,
};

const DEFAULT_REMINDER: ReminderSettings = {
  isEnabled: true,
  mode: 'before_expiry',
  minutesBeforeExpiry: 10,
  customDurationMinutes: 20,
  customStartTime: null,
  customExpiresAt: null,
  hasTriggered: false,
};

const DEFAULT_ALARM_CONFIG: AlarmConfig = {
  soundType: 'urgent',
  volume: 0.85,
  soundEnabled: true,
  vibrateEnabled: true,
};

export default function App() {
  const [isVipUnlocked, setIsVipUnlocked] = useState<boolean>(() => {
    try {
      const val = localStorage.getItem('meter_vip_unlocked_device');
      return val === 'true';
    } catch {
      return false;
    }
  });

  const [currentTime, setCurrentTime] = useState<number>(Date.now());

  const [ticket, setTicket] = useState<MeterTicket>(() => {
    try {
      const saved = localStorage.getItem('meter_active_ticket');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.id === 'ticket-default') {
          return { ...DEFAULT_TICKET, isActive: false };
        }
        return parsed;
      }
    } catch (e) {
      console.warn('Error loading saved ticket:', e);
    }
    return DEFAULT_TICKET;
  });

  const [reminder, setReminder] = useState<ReminderSettings>(() => {
    try {
      const saved = localStorage.getItem('meter_reminder_settings');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Error loading saved reminder:', e);
    }
    return DEFAULT_REMINDER;
  });

  const [alarmConfig, setAlarmConfig] = useState<AlarmConfig>(() => {
    try {
      const saved = localStorage.getItem('meter_alarm_config');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Error loading alarm config:', e);
    }
    return DEFAULT_ALARM_CONFIG;
  });

  const [activeAlarm, setActiveAlarm] = useState<{
    isRinging: boolean;
    reason: 'reminder' | 'expired';
  }>({
    isRinging: false,
    reason: 'reminder',
  });

  const [isTestingAlarm, setIsTestingAlarm] = useState<boolean>(false);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);
  const [draftStartTs, setDraftStartTs] = useState<number>(Date.now());
  const [draftExpiryTs, setDraftExpiryTs] = useState<number | null>(null);
  const ticketExpiredNotifiedRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem('meter_active_ticket', JSON.stringify(ticket));
    } catch (e) {
      console.warn(e);
    }
  }, [ticket]);

  useEffect(() => {
    try {
      localStorage.setItem('meter_reminder_settings', JSON.stringify(reminder));
    } catch (e) {
      console.warn(e);
    }
  }, [reminder]);

  useEffect(() => {
    try {
      localStorage.setItem('meter_alarm_config', JSON.stringify(alarmConfig));
    } catch (e) {
      console.warn(e);
    }
  }, [alarmConfig]);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      setCurrentTime(now);

      // Check walk-back reminder alarm trigger (strictly bounded between ticket startTime and expiresAt)
      if (reminder.isEnabled && !activeAlarm.isRinging && ticket.isActive) {
        // If currently snoozed, wait until snooze timestamp expires
        if (reminder.snoozeUntil) {
          if (now >= reminder.snoozeUntil) {
            triggerAlarmSound('reminder');
            setReminder((prev) => ({ ...prev, snoozeUntil: null, hasTriggered: true }));
          }
        } else if (!reminder.hasTriggered) {
          const totalSpan = Math.max(2, Math.round((ticket.expiresAt - ticket.startTime) / 60000));
          const maxScroll = Math.max(1, totalSpan - 1);
          const clampedMins = Math.max(1, Math.min(maxScroll, reminder.minutesBeforeExpiry ?? Math.min(15, maxScroll)));
          const triggerTime = ticket.expiresAt - clampedMins * 60 * 1000;
          if (now >= triggerTime) {
            triggerAlarmSound('reminder');
            setReminder((prev) => ({ ...prev, hasTriggered: true }));
          }
        }
      }

      // Check ticket expiration alarm
      if (ticket.isActive && now >= ticket.expiresAt && !activeAlarm.isRinging) {
        if (!ticketExpiredNotifiedRef.current) {
          ticketExpiredNotifiedRef.current = true;
          triggerAlarmSound('expired');
        }
      }
    }, 500);

    return () => clearInterval(timer);
  }, [reminder, ticket, activeAlarm.isRinging, alarmConfig]);

  const triggerAlarmSound = (reason: 'reminder' | 'expired') => {
    setActiveAlarm({ isRinging: true, reason });
    if (alarmConfig.soundEnabled) {
      alarmAudio.startAlarm(alarmConfig.soundType, alarmConfig.volume, alarmConfig.vibrateEnabled);
    }
    // Request screen wake lock so the phone screen stays active / illuminates
    alarmAudio.requestWakeLock();
  };

  const handleDismissAlarm = () => {
    alarmAudio.stopAlarm();
    setIsTestingAlarm(false);
    setActiveAlarm({ isRinging: false, reason: 'reminder' });
    setReminder((prev) => ({
      ...prev,
      snoozeUntil: null,
    }));
  };

  const handleSnooze = (minutes?: number) => {
    alarmAudio.stopAlarm();
    setIsTestingAlarm(false);
    setActiveAlarm({ isRinging: false, reason: 'reminder' });

    // Use the exact minutes configured for the walk-back reminder timer
    const totalSpan = Math.max(2, Math.round((ticket.expiresAt - ticket.startTime) / 60000));
    const maxScroll = Math.max(1, totalSpan - 1);
    const configuredMins = Math.max(1, Math.min(maxScroll, reminder.minutesBeforeExpiry ?? 10));
    const snoozeMinutes = minutes ?? configuredMins;

    const snoozeUntilTimestamp = Date.now() + snoozeMinutes * 60 * 1000;

    setReminder((prev) => ({
      ...prev,
      isEnabled: true,
      hasTriggered: true,
      snoozeUntil: snoozeUntilTimestamp,
    }));
  };

  const handleTestAlarmToggle = () => {
    if (isTestingAlarm) {
      alarmAudio.stopAlarm();
      setIsTestingAlarm(false);
      setActiveAlarm({ isRinging: false, reason: 'reminder' });
    } else {
      setIsTestingAlarm(true);
      triggerAlarmSound('reminder');
    }
  };

  const handleStartTicket = (startTs: number, expiryTs: number) => {
    const durationMinutes = Math.max(1, Math.round((expiryTs - startTs) / (60 * 1000)));
    ticketExpiredNotifiedRef.current = false;

    // Start background audio keep-alive so iOS Safari does not freeze when screen turns off
    alarmAudio.startKeepAlive();

    setTicket({
      id: `ticket-${Date.now()}`,
      startTime: startTs,
      expiresAt: expiryTs,
      totalDurationMinutes: durationMinutes,
      spotNumber: '',
      zone: '',
      notes: '',
      cost: '',
      isActive: true,
    });

    setReminder((prev) => ({
      ...prev,
      hasTriggered: false,
    }));
  };

  const handleUpdateExpiry = (newExpiryTs: number) => {
    ticketExpiredNotifiedRef.current = false;
    setTicket((prev) => {
      const durationMinutes = Math.max(1, Math.round((newExpiryTs - prev.startTime) / (60 * 1000)));
      return {
        ...prev,
        expiresAt: newExpiryTs,
        totalDurationMinutes: durationMinutes,
        isActive: true,
      };
    });
    setReminder((prev) => ({
      ...prev,
      hasTriggered: false,
    }));
  };

  const handleUpdateStartTime = (newStartTs: number) => {
    setTicket((prev) => {
      const durationMinutes = Math.max(1, Math.round((prev.expiresAt - newStartTs) / (60 * 1000)));
      return {
        ...prev,
        startTime: newStartTs,
        totalDurationMinutes: durationMinutes,
      };
    });
  };

  const handleExtendTicket = (additionalMinutes: number) => {
    setTicket((prev) => {
      const baseTime = prev.expiresAt > Date.now() ? prev.expiresAt : Date.now();
      const newExpiresAt = baseTime + additionalMinutes * 60 * 1000;
      ticketExpiredNotifiedRef.current = false;
      return {
        ...prev,
        expiresAt: newExpiresAt,
        totalDurationMinutes: prev.totalDurationMinutes + additionalMinutes,
        isActive: true,
      };
    });

    setReminder((prev) => ({
      ...prev,
      hasTriggered: false,
    }));
  };

  const handleClearTicket = () => {
    alarmAudio.stopAlarm();
    alarmAudio.stopKeepAlive();
    setTicket((prev) => ({
      ...prev,
      isActive: false,
    }));
  };

  return (
    <div className="relative min-h-screen bg-black text-neutral-100 flex flex-col selection:bg-neutral-800 selection:text-white">
      {/* Night Highway with Street Lights Background */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none" aria-hidden="true">
        <img
          src={nightHighwayImg}
          alt="Night Highway with Street Lights"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-95 brightness-110 contrast-110 scale-100"
        />
        {/* Subtle, translucent atmospheric vignette for see-through clarity */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/15 to-black/55" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(0,0,0,0.25)_70%,rgba(0,0,0,0.6)_100%)]" />
      </div>

      {!isVipUnlocked && (
        <VipLockScreen onUnlock={() => setIsVipUnlocked(true)} />
      )}

      {activeAlarm.isRinging && (
        <ActiveAlarmModal
          reason={activeAlarm.reason}
          ticket={ticket}
          currentTime={currentTime}
          snoozeDurationMinutes={
            Math.max(
              1,
              Math.min(
                Math.max(1, Math.round((ticket.expiresAt - ticket.startTime) / 60000) - 1),
                reminder.minutesBeforeExpiry ?? 10
              )
            )
          }
          onDismiss={handleDismissAlarm}
          onSnooze={handleSnooze}
          onExtendTicket={handleExtendTicket}
        />
      )}

      <div className="relative z-10 flex flex-col min-h-screen">
        <HeaderNav onOpenExport={() => setIsExportOpen(true)} />

        <ExportModal
          isOpen={isExportOpen}
          onClose={() => setIsExportOpen(false)}
        />

        <main className="flex-1 w-full max-w-md mx-auto px-4 py-5 space-y-4">
          {/* Ticket Expiration & Setup Card */}
          <TicketExpirationCard
            ticket={ticket}
            currentTime={currentTime}
            onStartTicket={handleStartTicket}
            onUpdateExpiry={handleUpdateExpiry}
            onUpdateStartTime={handleUpdateStartTime}
            onExtendTicket={handleExtendTicket}
            onClearTicket={handleClearTicket}
            onDraftTimesChange={(startTs, expiryTs) => {
              setDraftStartTs(startTs);
              setDraftExpiryTs(expiryTs);
            }}
          />

          {/* Walk-Back Reminder Alarm Card */}
          <ReminderTimerCard
            reminder={reminder}
            ticket={ticket}
            currentTime={currentTime}
            alarmConfig={alarmConfig}
            parkingStartTime={ticket.isActive ? ticket.startTime : draftStartTs}
            parkingExpiryTime={ticket.isActive ? ticket.expiresAt : draftExpiryTs}
            onUpdateReminder={(updates) => setReminder((prev) => ({ ...prev, ...updates }))}
            onUpdateAlarmConfig={(updates) => setAlarmConfig((prev) => ({ ...prev, ...updates }))}
            onTestAlarm={handleTestAlarmToggle}
            isTestingAlarm={isTestingAlarm}
          />
        </main>
      </div>
    </div>
  );
}
