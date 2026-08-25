import { Injectable } from '@nestjs/common';
import {
  DayPlanHealth,
  DayPlanHealthStatus,
  Task,
  TaskPriority,
  TaskStatus,
} from '@domate/types';

export interface ScheduleHealthInput {
  plannedTasks: Task[];
  totalPlannedMinutes: number;
  completedMinutes: number;
  capacityMinutes?: number; // default 420 (7h)
  overdueTasksCount?: number;
  replanCount?: number;
}

@Injectable()
export class ScheduleHealthAnalyzer {
  analyze(input: ScheduleHealthInput): DayPlanHealth {
    const {
      plannedTasks,
      totalPlannedMinutes,
      completedMinutes,
      capacityMinutes = 420,
      overdueTasksCount = 0,
      replanCount = 0,
    } = input;

    const activeTasks = plannedTasks.filter((t) => t.status !== TaskStatus.COMPLETED);
    const completedTasks = plannedTasks.filter((t) => t.status === TaskStatus.COMPLETED);
    const blockedTasks = activeTasks.filter((t) => t.isBlocked);
    const highUrgentTasks = activeTasks.filter(
      (t) => t.priority === TaskPriority.HIGH || t.priority === TaskPriority.URGENT
    );

    const remainingMinutes = Math.max(0, totalPlannedMinutes - completedMinutes);
    const completionPercentage =
      plannedTasks.length > 0
        ? Math.round((completedTasks.length / plannedTasks.length) * 100)
        : 0;

    let score = 100;
    const reasons: string[] = [];

    // Deduction 1: Workload Capacity Overload
    if (totalPlannedMinutes > capacityMinutes) {
      const deduction = totalPlannedMinutes >= capacityMinutes * 1.35 ? 30 : 20;
      score -= deduction;
      reasons.push(
        `Scheduled workload (${totalPlannedMinutes} mins) exceeds daily capacity (${capacityMinutes} mins)`
      );
    }

    // Deduction 2: Blocked Tasks Ratio
    if (activeTasks.length > 0) {
      const blockedRatio = blockedTasks.length / activeTasks.length;
      if (blockedRatio >= 0.5) {
        score -= 25;
        reasons.push(`${Math.round(blockedRatio * 100)}% of active tasks are currently blocked`);
      } else if (blockedRatio >= 0.3) {
        score -= 15;
        reasons.push(`${blockedTasks.length} tasks are blocked by upstream dependencies`);
      }
    }

    // Deduction 3: Priority Saturation
    if (highUrgentTasks.length >= 4) {
      score -= 15;
      reasons.push(`${highUrgentTasks.length} tasks are competing at HIGH/URGENT priority`);
    }

    // Deduction 4: Overdue Tasks Carryover
    if (overdueTasksCount >= 4) {
      score -= 20;
      reasons.push(`${overdueTasksCount} overdue tasks are accumulating backlog pressure`);
    } else if (overdueTasksCount >= 1) {
      score -= 10;
      reasons.push(`${overdueTasksCount} overdue task carried over`);
    }

    // Deduction 5: Multiple Replans
    if (replanCount >= 2) {
      score -= 10;
      reasons.push(`Day has been replanned ${replanCount} times today`);
    }

    // Clamp score 0 to 100
    score = Math.max(0, Math.min(100, score));

    // Status classification
    let status = DayPlanHealthStatus.HEALTHY;
    if (score >= 90) {
      status = DayPlanHealthStatus.EXCELLENT;
    } else if (score >= 75) {
      status = DayPlanHealthStatus.HEALTHY;
    } else if (score >= 55) {
      status = DayPlanHealthStatus.AT_RISK;
    } else if (score >= 35) {
      status = DayPlanHealthStatus.OVERLOADED;
    } else {
      status = DayPlanHealthStatus.RECOVERY_NEEDED;
    }

    if (reasons.length === 0) {
      reasons.push('Workload is balanced and properly aligned with daily capacity.');
    }

    return {
      status,
      score,
      reasons,
      metrics: {
        totalPlannedMinutes,
        completedMinutes,
        remainingMinutes,
        completionPercentage,
        activeTaskCount: activeTasks.length,
        highUrgentTaskCount: highUrgentTasks.length,
        blockedTaskCount: blockedTasks.length,
        overdueTaskCount: overdueTasksCount,
        replanCount,
      },
    };
  }
}
