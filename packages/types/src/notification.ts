export enum NotificationChannel {
  IN_APP = 'IN_APP',
  WEB = 'WEB',
  MOBILE = 'MOBILE',
  EMAIL = 'EMAIL',
}

export enum NotificationType {
  TASK_REMINDER = 'TASK_REMINDER',
  DEADLINE_WARNING = 'DEADLINE_WARNING',
  ALARM = 'ALARM',
  REVIEW_REQUEST = 'REVIEW_REQUEST',
  REVIEW_COMPLETED = 'REVIEW_COMPLETED',
  TASK_ASSIGNED = 'TASK_ASSIGNED',
  BLOCKER_RESOLVED = 'BLOCKER_RESOLVED',
  TASK_BLOCKED = 'TASK_BLOCKED',
  DAY_PLAN_ALERT = 'DAY_PLAN_ALERT',
  SYSTEM = 'SYSTEM',
}

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, unknown> | null;
  isRead: boolean;
  readAt?: Date | null;
  createdAt: Date;
}
