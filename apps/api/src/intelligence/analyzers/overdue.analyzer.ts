import { Injectable } from '@nestjs/common';
import {
  IntelligenceSignal,
  IntelligenceSignalType,
  SignalSeverity,
  Task,
  TaskStatus,
} from '@domate/types';

export interface OverdueAnalyzerInput {
  overdueTasks: Task[];
}

@Injectable()
export class OverdueAnalyzer {
  analyze(input: OverdueAnalyzerInput): IntelligenceSignal[] {
    const signals: IntelligenceSignal[] = [];
    const activeOverdue = input.overdueTasks.filter(
      (t) => t.status !== TaskStatus.COMPLETED
    );

    if (activeOverdue.length >= 3) {
      const isSevere = activeOverdue.length >= 5;
      signals.push({
        type: IntelligenceSignalType.OVERDUE_CLUSTER,
        severity: isSevere ? SignalSeverity.HIGH : SignalSeverity.MEDIUM,
        confidence: 0.95,
        evidence: {
          metrics: {
            overdueCount: activeOverdue.length,
          },
          taskIds: activeOverdue.map((t) => t.id),
        },
        explanation: `You have ${activeOverdue.length} overdue tasks accumulated. Attempting all of them at once will overload your day plan. Focus on the 2 highest-impact tasks and reschedule the rest intentionally.`,
      });
    }

    return signals;
  }
}
