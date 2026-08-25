export enum ReminderPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

export enum ReminderStatus {
  SCHEDULED = 'SCHEDULED',
  TRIGGERED = 'TRIGGERED',
  SNOOZED = 'SNOOZED',
  DISMISSED = 'DISMISSED',
  CANCELLED = 'CANCELLED',
}

export enum RecurrenceFrequency {
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
  YEARLY = 'YEARLY',
  CUSTOM = 'CUSTOM',
}

export interface Reminder {
  id: string;
  userId: string;
  title: string;
  description?: string | null;
  remindAt: Date;
  status: ReminderStatus;
  priority: ReminderPriority;
  taskId?: string | null;
  eventId?: string | null;
  recurrence?: RecurrenceFrequency | null;
  recurrenceRule?: string | null;
  snoozedUntil?: Date | null;
  snoozeCount: number;
  createdAt: Date;
  updatedAt: Date;
}
