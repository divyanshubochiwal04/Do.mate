export enum CalendarEventType {
  TASK = 'TASK',
  REMINDER = 'REMINDER',
  ALARM = 'ALARM',
  EVENT = 'EVENT',
  BIRTHDAY = 'BIRTHDAY',
  ANNIVERSARY = 'ANNIVERSARY',
  MEETING = 'MEETING',
  REVIEW = 'REVIEW',
}

export interface CalendarItem {
  id: string;
  userId: string;
  title: string;
  description?: string | null;
  type: CalendarEventType;
  start: Date;
  end?: Date | null;
  allDay: boolean;
  referenceId?: string | null;
  metadata?: Record<string, unknown> | null;
  color?: string | null;
  createdAt: Date;
  updatedAt: Date;
}
