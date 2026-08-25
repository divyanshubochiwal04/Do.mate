export enum MessageSender {
  USER = 'USER',
  SYSTEM = 'SYSTEM',
  AGENT = 'AGENT',
}

export enum ActionCardType {
  TASK_CREATED = 'TASK_CREATED',
  TASK_UPDATED = 'TASK_UPDATED',
  TASK_LIST = 'TASK_LIST',
  REMINDER_CREATED = 'REMINDER_CREATED',
  ALARM_CREATED = 'ALARM_CREATED',
  CALENDAR_EVENT = 'CALENDAR_EVENT',
  DAY_PLAN = 'DAY_PLAN',
  BLOCKER_ALERT = 'BLOCKER_ALERT',
  REVIEW_STATUS = 'REVIEW_STATUS',
  REPORT_SUMMARY = 'REPORT_SUMMARY',
  CONFIRMATION_PROMPT = 'CONFIRMATION_PROMPT',
  CLARIFICATION_PROMPT = 'CLARIFICATION_PROMPT',
  ERROR_ALERT = 'ERROR_ALERT',
}

export interface ActionCardPayload {
  type: ActionCardType;
  title: string;
  data: Record<string, unknown>;
  quickActions?: Array<{
    label: string;
    action: string;
    payload?: Record<string, unknown>;
  }>;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  sender: MessageSender;
  content: string;
  actionCard?: ActionCardPayload | null;
  createdAt: Date;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  contextTaskId?: string | null;
  contextProjectId?: string | null;
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
}
