import { Injectable } from '@nestjs/common';
import {
  CarryoverActionType,
  Task,
  TaskCarryoverDecision,
  TaskPriority,
  TaskStatus,
} from '@domate/types';

@Injectable()
export class CarryoverPlannerService {
  planCarryover(tasks: Task[], targetTomorrowDateStr: string): TaskCarryoverDecision[] {
    const decisions: TaskCarryoverDecision[] = [];

    const unfinished = tasks.filter((t) => t.status !== TaskStatus.COMPLETED);

    for (const task of unfinished) {
      if (task.isBlocked || task.status === TaskStatus.BLOCKED) {
        decisions.push({
          taskId: task.id,
          action: CarryoverActionType.KEEP_BLOCKED,
          reason: 'Task is blocked by dependencies; not scheduled for tomorrow until unblocked.',
        });
        continue;
      }

      if (task.priority === TaskPriority.URGENT || (task.dueDate && new Date(task.dueDate) < new Date())) {
        decisions.push({
          taskId: task.id,
          action: CarryoverActionType.CARRY_FORWARD,
          reason: 'Urgent or overdue task automatically prioritized for tomorrow’s plan.',
          targetDate: targetTomorrowDateStr,
        });
        continue;
      }

      if (task.priority === TaskPriority.LOW) {
        decisions.push({
          taskId: task.id,
          action: CarryoverActionType.RECOMMEND_DEFER,
          reason: 'Low-priority unfinished task moved to backlog rather than overloading tomorrow.',
        });
        continue;
      }

      decisions.push({
        taskId: task.id,
        action: CarryoverActionType.CARRY_FORWARD,
        reason: 'Standard task scheduled for tomorrow.',
        targetDate: targetTomorrowDateStr,
      });
    }

    return decisions;
  }
}
