import { Injectable } from '@nestjs/common';
import {
  DailyIntelligenceResponse,
  DayPlanHealth,
  DayPlanHealthStatus,
  IntelligenceSignal,
  IntelligenceSignalType,
  Recommendation,
} from '@domate/types';

@Injectable()
export class DailyInsightsService {
  buildDailyResponse(
    date: string,
    health: DayPlanHealth,
    signals: IntelligenceSignal[],
    recommendations: Recommendation[]
  ): DailyIntelligenceResponse {
    let summary = 'Your daily schedule is balanced and ready for execution.';

    if (health.status === DayPlanHealthStatus.OVERLOADED || health.status === DayPlanHealthStatus.RECOVERY_NEEDED) {
      summary = `Your plan is severely overloaded (${health.metrics.totalPlannedMinutes} mins planned). Prioritize top tasks to prevent burnout.`;
    } else if (health.status === DayPlanHealthStatus.AT_RISK) {
      const hasBlocked = signals.some((s) => s.type === IntelligenceSignalType.BLOCKED_WORK_RATIO);
      const hasOverload = signals.some((s) => s.type === IntelligenceSignalType.OVERLOADED_DAY);

      if (hasBlocked) {
        summary = 'Execution is at risk due to dependency blockers on multiple active tasks.';
      } else if (hasOverload) {
        summary = 'Your scheduled workload is pushing daily capacity limits. Consider deferring secondary items.';
      } else {
        summary = 'Your daily plan requires attention to maintain target completion velocity.';
      }
    } else if (health.status === DayPlanHealthStatus.EXCELLENT) {
      summary = 'Optimal focus balance! Planned workload aligns well with available capacity.';
    }

    return {
      date,
      dayPlanHealth: health,
      signals,
      recommendations,
      summary,
    };
  }
}
