export enum CoreIntent {
  CREATE_TASK = 'CREATE_TASK',
  UPDATE_TASK = 'UPDATE_TASK',
  DELETE_TASK = 'DELETE_TASK',
  COMPLETE_TASK = 'COMPLETE_TASK',
  REOPEN_TASK = 'REOPEN_TASK',
  START_TASK = 'START_TASK',
  PAUSE_TASK = 'PAUSE_TASK',
  RESUME_TASK = 'RESUME_TASK',
  ASSIGN_TASK = 'ASSIGN_TASK',
  UNASSIGN_TASK = 'UNASSIGN_TASK',
  SET_PRIORITY = 'SET_PRIORITY',
  SET_DEADLINE = 'SET_DEADLINE',
  SET_START_DATE = 'SET_START_DATE',
  CREATE_REMINDER = 'CREATE_REMINDER',
  UPDATE_REMINDER = 'UPDATE_REMINDER',
  DELETE_REMINDER = 'DELETE_REMINDER',
  CREATE_ALARM = 'CREATE_ALARM',
  UPDATE_ALARM = 'UPDATE_ALARM',
  DELETE_ALARM = 'DELETE_ALARM',
  CREATE_EVENT = 'CREATE_EVENT',
  UPDATE_EVENT = 'UPDATE_EVENT',
  DELETE_EVENT = 'DELETE_EVENT',
  CREATE_DEPENDENCY = 'CREATE_DEPENDENCY',
  REMOVE_DEPENDENCY = 'REMOVE_DEPENDENCY',
  MARK_BLOCKED = 'MARK_BLOCKED',
  RESOLVE_BLOCKER = 'RESOLVE_BLOCKER',
  REQUEST_REVIEW = 'REQUEST_REVIEW',
  APPROVE_REVIEW = 'APPROVE_REVIEW',
  REJECT_REVIEW = 'REJECT_REVIEW',
  SUBMIT_PROGRESS = 'SUBMIT_PROGRESS',
  GET_TODAY_PLAN = 'GET_TODAY_PLAN',
  CREATE_DAY_PLAN = 'CREATE_DAY_PLAN',
  START_DAY_PLAN = 'START_DAY_PLAN',
  REPLAN_DAY = 'REPLAN_DAY',
  GET_REPORT = 'GET_REPORT',
  GET_TASKS = 'GET_TASKS',
  GET_OVERDUE_TASKS = 'GET_OVERDUE_TASKS',
  GET_PENDING_TASKS = 'GET_PENDING_TASKS',
  GET_BLOCKED_TASKS = 'GET_BLOCKED_TASKS',
  GET_INTELLIGENCE_INSIGHTS = 'GET_INTELLIGENCE_INSIGHTS',
  GET_WORKLOAD_STATUS = 'GET_WORKLOAD_STATUS',
  GET_NEXT_BEST_ACTION = 'GET_NEXT_BEST_ACTION',
  REPLAN_REMAINING_DAY = 'REPLAN_REMAINING_DAY',
  GET_RECOVERY_PLAN = 'GET_RECOVERY_PLAN',
  UNKNOWN = 'UNKNOWN',
}

export interface ExtractedEntities {
  taskTitle?: string;
  taskId?: string;
  assigneeName?: string;
  assigneeId?: string;
  priority?: string;
  dueDate?: Date | null;
  startDate?: Date | null;
  time?: string;
  durationMinutes?: number;
  tags?: string[];
  dependencyTargetTitle?: string;
  dependencyTargetId?: string;
  dependencyType?: string;
  blockerReason?: string;
  timeframe?: string;
  recurrence?: string;
  alarmTime?: string;
  customText?: string;
}

export interface NlpParseResult {
  rawMessage: string;
  normalizedMessage: string;
  intent: CoreIntent;
  confidence: number; // 0.0 to 1.0
  entities: ExtractedEntities;
  isAmbiguous: boolean;
  clarificationPrompt?: string;
  suggestedActions?: string[];
  subActions?: Array<{
    intent: CoreIntent;
    confidence: number;
    entities: ExtractedEntities;
    rawClause: string;
  }>;
}
