import { Injectable } from '@nestjs/common';
import {
  IntelligenceSignal,
  IntelligenceSignalType,
  SignalSeverity,
  Task,
  TaskPriority,
  TaskStatus,
} from '@domate/types';

export interface PriorityAnalyzerInput {
  tasks: Task[];
}

@Injectable()
export class PriorityAnalyzer {
  analyze(input: PriorityAnalyzerInput): IntelligenceSignal[] {
    const signals: IntelligenceSignal[] = [];
    const activeTasks = input.tasks.filter((t) => t.status !== TaskStatus.COMPLETED);

    const highUrgentTasks = activeTasks.filter(
      (t) => t.priority === TaskPriority.HIGH || t.priority === TaskPriority.URGENT
    );

    // 1. Priority Saturation / Conflict
    if (highUrgentTasks.length >= 4) {
      const isSevere = highUrgentTasks.length >= 6;
      signals.push({
        type: IntelligenceSignalType.PRIORITY_CONFLICT,
        severity: isSevere ? SignalSeverity.HIGH : SignalSeverity.MEDIUM,
        confidence: 0.9,
        evidence: {
          metrics: {
            highUrgentCount: highUrgentTasks.length,
            totalActive: activeTasks.length,
          },
          taskIds: highUrgentTasks.map((t) => t.id),
        },
        explanation: `${highUrgentTasks.length} tasks are marked HIGH or URGENT today. Priority dilution reduces focus clarity when too many tasks compete for top attention.`,
      });
    }

    // 2. Urgent Tasks Missing Due Dates
    const urgentWithoutDueDate = activeTasks.filter(
      (t) => t.priority === TaskPriority.URGENT && !t.dueDate
    );

    if (urgentWithoutDueDate.length >= 2) {
      signals.push({
        type: IntelligenceSignalType.PRIORITY_CONFLICT,
        severity: SignalSeverity.LOW,
        confidence: 0.85,
        evidence: {
          metrics: {
            urgentWithoutDueDateCount: urgentWithoutDueDate.length,
          },
          taskIds: urgentWithoutDueDate.map((t) => t.id),
        },
        explanation: `${urgentWithoutDueDate.length} tasks are marked URGENT but have no deadline, risking operational ambiguity.`,
      });
    }

    return signals;
  }
}
