import { Injectable } from '@nestjs/common';
import {
  ExecutionContext,
  ScheduleDriftSignal,
  ScheduleDriftSignalType,
  Task,
  TaskPriority,
  TaskStatus,
} from '@domate/types';

export interface ScheduleDriftInput {
  context: ExecutionContext;
  plannedTasks: Task[];
  allActiveTasks: Task[];
}

@Injectable()
export class ScheduleDriftAnalyzer {
  analyze(input: ScheduleDriftInput): ScheduleDriftSignal[] {
    const signals: ScheduleDriftSignal[] = [];
    const { context, plannedTasks, allActiveTasks } = input;

    // 1. BEHIND_SCHEDULE: Remaining planned work > available capacity
    if (
      context.remainingEstimatedMinutes > context.availablePlanningCapacityMinutes &&
      context.remainingEstimatedMinutes > 0
    ) {
      const deficit = context.remainingEstimatedMinutes - context.availablePlanningCapacityMinutes;
      signals.push({
        type: ScheduleDriftSignalType.BEHIND_SCHEDULE,
        severity: deficit > 120 ? 'HIGH' : 'MEDIUM',
        explanation: `Remaining planned work (${context.remainingEstimatedMinutes}m) exceeds available buffered capacity (${context.availablePlanningCapacityMinutes}m) by ${deficit}m.`,
        metrics: {
          remainingMinutes: context.remainingEstimatedMinutes,
          availableCapacity: context.availablePlanningCapacityMinutes,
          deficitMinutes: deficit,
        },
      });
    }

    // 2. CAPACITY_EXCEEDED: Total planned load is over realistic capacity
    if (context.totalPlannedMinutes > context.availablePlanningCapacityMinutes * 1.35) {
      signals.push({
        type: ScheduleDriftSignalType.CAPACITY_EXCEEDED,
        severity: 'HIGH',
        explanation: `Initial scheduled workload (${context.totalPlannedMinutes}m) severely exceeds realistic productive capacity (${context.availablePlanningCapacityMinutes}m).`,
        metrics: {
          totalPlannedMinutes: context.totalPlannedMinutes,
          availableCapacity: context.availablePlanningCapacityMinutes,
        },
      });
    }

    // 3. BLOCKER_DISRUPTION: Planned task is currently blocked
    const blockedPlannedTasks = plannedTasks.filter(
      (t) => t.isBlocked && t.status !== TaskStatus.COMPLETED
    );
    if (blockedPlannedTasks.length > 0) {
      signals.push({
        type: ScheduleDriftSignalType.BLOCKER_DISRUPTION,
        severity: blockedPlannedTasks.length >= 2 ? 'HIGH' : 'MEDIUM',
        explanation: `${blockedPlannedTasks.length} planned task(s) are currently blocked by upstream dependencies.`,
        metrics: {
          blockedPlannedCount: blockedPlannedTasks.length,
        },
      });
    }

    // 4. NEW_PRIORITY_CONFLICT: Urgent tasks exist that are NOT in today's plan
    const plannedTaskIds = new Set(plannedTasks.map((t) => t.id));
    const unscheduledUrgent = allActiveTasks.filter(
      (t) =>
        (t.priority === TaskPriority.URGENT || t.priority === TaskPriority.HIGH) &&
        !plannedTaskIds.has(t.id) &&
        !t.isBlocked
    );
    if (unscheduledUrgent.length > 0) {
      signals.push({
        type: ScheduleDriftSignalType.NEW_PRIORITY_CONFLICT,
        severity: 'MEDIUM',
        explanation: `${unscheduledUrgent.length} high/urgent task(s) in backlog are competing for today's attention without being scheduled.`,
        metrics: {
          unscheduledHighUrgentCount: unscheduledUrgent.length,
        },
      });
    }

    // 5. REPLAN_FATIGUE: Intraday replans >= 2
    if (context.replanCount >= 2) {
      signals.push({
        type: ScheduleDriftSignalType.REPLAN_FATIGUE,
        severity: 'LOW',
        explanation: `Day has been replanned ${context.replanCount} times today. Scope reduction is recommended over repeated micro-shifts.`,
        metrics: {
          replanCount: context.replanCount,
        },
      });
    }

    return signals;
  }
}
