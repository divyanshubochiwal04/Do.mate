import { Injectable } from '@nestjs/common';
import {
  IntelligenceSignal,
  IntelligenceSignalType,
  SignalSeverity,
  Task,
} from '@domate/types';

export interface ExecutionAnalyzerInput {
  tasks: Task[];
  completedCount: number;
  totalPlannedCount: number;
}

@Injectable()
export class ExecutionAnalyzer {
  analyze(input: ExecutionAnalyzerInput): IntelligenceSignal[] {
    const signals: IntelligenceSignal[] = [];
    const { tasks, completedCount, totalPlannedCount } = input;

    // 1. Estimation Drift Analysis (Only if actual duration data is populated)
    const tasksWithActuals = tasks.filter(
      (t) => (t.actualDurationMinutes || 0) > 0 && (t.estimatedDurationMinutes || 0) > 0
    );

    if (tasksWithActuals.length >= 2) {
      let totalEst = 0;
      let totalAct = 0;

      for (const t of tasksWithActuals) {
        totalEst += t.estimatedDurationMinutes || 0;
        totalAct += t.actualDurationMinutes || 0;
      }

      const driftRatio = totalAct / totalEst;
      if (driftRatio >= 1.35) {
        signals.push({
          type: IntelligenceSignalType.ESTIMATION_DRIFT,
          severity: driftRatio >= 1.6 ? SignalSeverity.HIGH : SignalSeverity.MEDIUM,
          confidence: 0.85,
          evidence: {
            metrics: {
              averageEstimated: Math.round(totalEst / tasksWithActuals.length),
              averageActual: Math.round(totalAct / tasksWithActuals.length),
              driftRatio: Number(driftRatio.toFixed(2)),
              sampleSize: tasksWithActuals.length,
            },
            taskIds: tasksWithActuals.map((t) => t.id),
          },
          explanation: `Actual execution time is averaging ${Math.round((driftRatio - 1) * 100)}% longer than planned estimates across recorded tasks.`,
        });
      }
    }

    // 2. Low Completion Rate (Requires at least 4 planned tasks)
    if (totalPlannedCount >= 4) {
      const completionRate = completedCount / totalPlannedCount;
      if (completionRate < 0.25) {
        signals.push({
          type: IntelligenceSignalType.LOW_COMPLETION_RATE,
          severity: SignalSeverity.MEDIUM,
          confidence: 0.8,
          evidence: {
            metrics: {
              completed: completedCount,
              totalPlanned: totalPlannedCount,
              ratePercent: Math.round(completionRate * 100),
            },
          },
          explanation: `Only ${Math.round(completionRate * 100)}% (${completedCount}/${totalPlannedCount}) of scheduled tasks have been completed today.`,
        });
      }
    }

    return signals;
  }
}
