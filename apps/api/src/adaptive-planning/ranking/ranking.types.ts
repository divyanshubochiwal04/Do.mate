import { Task } from '@domate/types';

export interface TaskDependencyInfo {
  taskId: string;
  blockedByTaskIds: string[];
  blocksTaskIds: string[];
}

export interface TaskScoringContext {
  task: Task;
  isCurrentlyScheduled: boolean;
  isOverdue: boolean;
  isDueToday: boolean;
  isDueTomorrow: boolean;
  blocksOtherTasksCount: number;
  unblocksCriticalCount: number;
  isCarryover: boolean;
  remainingCapacityMinutes: number;
}
