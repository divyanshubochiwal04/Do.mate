import { Injectable } from '@nestjs/common';
import {
  IntelligenceSignal,
  IntelligenceSignalType,
  SignalSeverity,
  Task,
  TaskStatus,
} from '@domate/types';

export interface WorkloadAnalyzerInput {
  tasks: Task[];
  plannedMinutes: number;
  availableCapacityMinutes?: number; // default 420 (7h)
}

@Injectable()
export class WorkloadAnalyzer {
  analyze(input: WorkloadAnalyzerInput): IntelligenceSignal[] {
    const signals: IntelligenceSignal[] = [];
    const { tasks, plannedMinutes, availableCapacityMinutes = 420 } = input;

    const activeTasks = tasks.filter((t) => t.status !== TaskStatus.COMPLETED);
    const blockedTasks = activeTasks.filter((t) => t.isBlocked);

    // 1. Overloaded Day
    if (plannedMinutes > availableCapacityMinutes) {
      const overloadMinutes = plannedMinutes - availableCapacityMinutes;
      const isExtreme = plannedMinutes >= availableCapacityMinutes * 1.35;

      signals.push({
        type: IntelligenceSignalType.OVERLOADED_DAY,
        severity: isExtreme ? SignalSeverity.HIGH : SignalSeverity.MEDIUM,
        confidence: 0.95,
        evidence: {
          metrics: {
            plannedMinutes,
            capacityMinutes: availableCapacityMinutes,
            overloadMinutes,
            activeTaskCount: activeTasks.length,
          },
          taskIds: activeTasks.map((t) => t.id),
        },
        explanation: `Scheduled workload (${plannedMinutes} mins) exceeds available daily capacity (${availableCapacityMinutes} mins) by ${overloadMinutes} mins.`,
      });
    }

    // 2. Blocked Work Ratio
    if (activeTasks.length > 0) {
      const blockedRatio = blockedTasks.length / activeTasks.length;
      if (blockedRatio >= 0.3) {
        signals.push({
          type: IntelligenceSignalType.BLOCKED_WORK_RATIO,
          severity: blockedRatio >= 0.5 ? SignalSeverity.HIGH : SignalSeverity.MEDIUM,
          confidence: 0.9,
          evidence: {
            metrics: {
              blockedCount: blockedTasks.length,
              activeCount: activeTasks.length,
              blockedPercentage: Math.round(blockedRatio * 100),
            },
            taskIds: blockedTasks.map((t) => t.id),
          },
          explanation: `${Math.round(blockedRatio * 100)}% of your active tasks (${blockedTasks.length}/${activeTasks.length}) are currently blocked by dependencies.`,
        });
      }
    }

    return signals;
  }
}
