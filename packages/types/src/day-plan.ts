export enum DayPlanStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum DayPlanItemStatus {
  SCHEDULED = 'SCHEDULED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  PAUSED = 'PAUSED',
  SKIPPED = 'SKIPPED',
  BLOCKED = 'BLOCKED',
}

export interface DayPlanItem {
  id: string;
  planId: string;
  taskId: string;
  order: number;
  startTime?: Date | null;
  endTime?: Date | null;
  estimatedMinutes: number;
  actualMinutes?: number | null;
  status: DayPlanItemStatus;
  notes?: string | null;
}

export interface DayPlan {
  id: string;
  userId: string;
  date: string; // "YYYY-MM-DD"
  status: DayPlanStatus;
  targetWorkingHours: number;
  totalPlannedMinutes: number;
  totalCompletedMinutes: number;
  items: DayPlanItem[];
  createdAt: Date;
  updatedAt: Date;
}
