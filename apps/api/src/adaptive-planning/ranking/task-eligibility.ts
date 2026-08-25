import { Task, TaskEligibilityResult, TaskEligibilityStatus, TaskStatus } from '@domate/types';

export class TaskEligibilityFilter {
  static evaluate(task: Task, currentUserId: string): TaskEligibilityResult {
    if (!task || !task.id) {
      return {
        taskId: task?.id || 'unknown',
        eligible: false,
        status: TaskEligibilityStatus.INVALID,
        reason: 'Task record is invalid or missing ID',
      };
    }

    if (task.userId !== currentUserId) {
      return {
        taskId: task.id,
        eligible: false,
        status: TaskEligibilityStatus.INVALID,
        reason: 'Task belongs to a different user',
      };
    }

    if (task.status === TaskStatus.COMPLETED) {
      return {
        taskId: task.id,
        eligible: false,
        status: TaskEligibilityStatus.COMPLETED,
        reason: 'Task is already completed',
      };
    }

    if (task.isBlocked || task.status === TaskStatus.BLOCKED) {
      return {
        taskId: task.id,
        eligible: false,
        status: TaskEligibilityStatus.BLOCKED,
        reason: task.blockerReason || 'Task is blocked by upstream dependencies',
      };
    }

    return {
      taskId: task.id,
      eligible: true,
      status: TaskEligibilityStatus.ELIGIBLE,
    };
  }
}
