export enum AutomationTriggerType {
  TASK_STATUS_CHANGED = 'TASK_STATUS_CHANGED',
  TASK_OVERDUE = 'TASK_OVERDUE',
  DEPENDENCY_RESOLVED = 'DEPENDENCY_RESOLVED',
  REVIEW_APPROVED = 'REVIEW_APPROVED',
  REVIEW_REJECTED = 'REVIEW_REJECTED',
  SCHEDULED_TIME = 'SCHEDULED_TIME',
}

export enum AutomationActionType {
  SEND_NOTIFICATION = 'SEND_NOTIFICATION',
  UPDATE_TASK_STATUS = 'UPDATE_TASK_STATUS',
  AUTO_UNBLOCK = 'AUTO_UNBLOCK',
  ASSIGN_USER = 'ASSIGN_USER',
  TRIGGER_WEBHOOK = 'TRIGGER_WEBHOOK',
}

export interface AutomationRule {
  id: string;
  userId: string;
  name: string;
  trigger: AutomationTriggerType;
  conditions: Record<string, unknown>;
  action: AutomationActionType;
  actionParams: Record<string, unknown>;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
