export interface MeterTicket {
  id: string;
  startTime: number; // timestamp in ms
  expiresAt: number; // timestamp in ms
  totalDurationMinutes: number;
  spotNumber: string;
  zone: string;
  notes: string;
  cost: string;
  isActive: boolean;
}

export type ReminderMode = 'before_expiry' | 'custom_timer';

export interface ReminderSettings {
  isEnabled: boolean;
  mode: ReminderMode;
  minutesBeforeExpiry: number; // e.g. 10
  customDurationMinutes: number; // e.g. 25
  customStartTime: number | null;
  customExpiresAt: number | null;
  hasTriggered: boolean;
  snoozeUntil?: number | null;
}

export type AlarmSoundType = 'urgent' | 'radar' | 'digital' | 'chime' | 'siren' | 'bell';

export interface AlarmConfig {
  soundType: AlarmSoundType;
  volume: number; // 0.1 to 1.0
  soundEnabled: boolean;
  vibrateEnabled: boolean;
}
