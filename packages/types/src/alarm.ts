export enum AlarmStatus {
  ENABLED = 'ENABLED',
  DISABLED = 'DISABLED',
  RINGING = 'RINGING',
  SNOOZED = 'SNOOZED',
  DISMISSED = 'DISMISSED',
  MISSED = 'MISSED',
}

export interface Alarm {
  id: string;
  userId: string;
  title: string;
  time: string; // "HH:mm" e.g. "07:30"
  daysOfWeek: number[]; // 0=Sunday, 1=Monday... 6=Saturday
  isEnabled: boolean;
  status: AlarmStatus;
  soundName?: string | null;
  vibrate: boolean;
  snoozeDurationMinutes: number;
  snoozeCount: number;
  autoStopMinutes: number;
  taskId?: string | null;
  createdAt: Date;
  updatedAt: Date;
}
