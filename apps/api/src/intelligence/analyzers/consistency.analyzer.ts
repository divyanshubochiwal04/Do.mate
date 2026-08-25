import { Injectable } from '@nestjs/common';
import {
  IntelligenceSignal,
  IntelligenceSignalType,
  SignalSeverity,
} from '@domate/types';

export interface ConsistencyHistoryInput {
  currentWeekCompleted: number;
  currentWeekPlanned: number;
  previousWeekCompleted: number;
  previousWeekPlanned: number;
}

@Injectable()
export class ConsistencyAnalyzer {
  analyze(input: ConsistencyHistoryInput): IntelligenceSignal[] {
    const signals: IntelligenceSignal[] = [];
    const {
      currentWeekCompleted,
      currentWeekPlanned,
      previousWeekCompleted,
      previousWeekPlanned,
    } = input;

    // Guard: Minimum evidence required (at least 3 tasks across periods)
    if (currentWeekPlanned + previousWeekPlanned < 3) {
      return signals;
    }

    const currentRate =
      currentWeekPlanned > 0 ? currentWeekCompleted / currentWeekPlanned : 0;
    const prevRate =
      previousWeekPlanned > 0 ? previousWeekCompleted / previousWeekPlanned : 0;

    // 1. Consistency Drop (requires prior baseline >= 3 tasks)
    if (previousWeekPlanned >= 3 && currentWeekPlanned >= 3) {
      const drop = prevRate - currentRate;
      if (drop >= 0.25) {
        signals.push({
          type: IntelligenceSignalType.CONSISTENCY_DROP,
          severity: drop >= 0.4 ? SignalSeverity.HIGH : SignalSeverity.MEDIUM,
          confidence: 0.85,
          evidence: {
            metrics: {
              currentCompletionRate: Math.round(currentRate * 100),
              previousCompletionRate: Math.round(prevRate * 100),
              dropPercentage: Math.round(drop * 100),
            },
          },
          explanation: `Completion rate fell from ${Math.round(prevRate * 100)}% last week to ${Math.round(currentRate * 100)}% this week.`,
        });
      }
    }

    // 2. Healthy Momentum
    if (currentWeekPlanned >= 4 && currentRate >= 0.75) {
      signals.push({
        type: IntelligenceSignalType.HEALTHY_MOMENTUM,
        severity: SignalSeverity.INFO,
        confidence: 0.9,
        evidence: {
          metrics: {
            completionRate: Math.round(currentRate * 100),
            completedCount: currentWeekCompleted,
            plannedCount: currentWeekPlanned,
          },
        },
        explanation: `Strong execution consistency with a ${Math.round(currentRate * 100)}% task completion rate this week.`,
      });
    }

    return signals;
  }
}
