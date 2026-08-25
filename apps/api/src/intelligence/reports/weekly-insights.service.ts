import { Injectable } from '@nestjs/common';
import {
  IntelligenceSignal,
  Recommendation,
  WeeklyIntelligenceResponse,
} from '@domate/types';

export interface WeeklyReportInput {
  timeframe: string;
  currentWeekCompleted: number;
  currentWeekPlanned: number;
  previousWeekCompleted: number;
  previousWeekPlanned: number;
  overdueCount: number;
  dailyMinutes: number[];
  replanCount: number;
  dayStats: Array<{ date: string; dayName: string; completed: number; total: number }>;
  signals: IntelligenceSignal[];
  recommendations: Recommendation[];
}

@Injectable()
export class WeeklyInsightsService {
  buildWeeklyResponse(input: WeeklyReportInput): WeeklyIntelligenceResponse {
    const {
      timeframe,
      currentWeekCompleted,
      currentWeekPlanned,
      previousWeekCompleted,
      previousWeekPlanned,
      overdueCount,
      dailyMinutes,
      replanCount,
      dayStats,
      signals,
      recommendations,
    } = input;

    const currentRate =
      currentWeekPlanned > 0
        ? Math.round((currentWeekCompleted / currentWeekPlanned) * 100)
        : 0;
    const prevRate =
      previousWeekPlanned > 0
        ? Math.round((previousWeekCompleted / previousWeekPlanned) * 100)
        : 0;

    let direction: 'UP' | 'DOWN' | 'STABLE' = 'STABLE';
    if (currentRate > prevRate + 5) direction = 'UP';
    else if (currentRate < prevRate - 5) direction = 'DOWN';

    const avgDailyMins =
      dailyMinutes.length > 0
        ? Math.round(dailyMinutes.reduce((a, b) => a + b, 0) / dailyMinutes.length)
        : 0;

    // Identify strongest & weakest day
    let strongestDay: string | undefined;
    let weakestDay: string | undefined;
    let maxCompleted = -1;
    let minCompleted = Infinity;

    for (const d of dayStats) {
      if (d.completed > maxCompleted && d.completed > 0) {
        maxCompleted = d.completed;
        strongestDay = d.dayName;
      }
      if (d.completed < minCompleted && d.total > 0) {
        minCompleted = d.completed;
        weakestDay = d.dayName;
      }
    }

    const recurringIssues: string[] = [];
    const improvements: string[] = [];

    if (overdueCount >= 3) {
      recurringIssues.push(`${overdueCount} overdue tasks carried across days`);
    }
    if (replanCount >= 3) {
      recurringIssues.push('Frequent intraday replanning indicates initial over-commitment');
    }
    if (direction === 'DOWN') {
      recurringIssues.push(`Completion velocity dropped ${prevRate - currentRate}% vs prior week`);
    }

    if (direction === 'UP') {
      improvements.push(`Completion rate improved by ${currentRate - prevRate}% week-over-week`);
    }
    if (currentRate >= 80 && currentWeekCompleted >= 5) {
      improvements.push('High execution consistency sustained throughout the week');
    }
    if (replanCount <= 1 && currentWeekCompleted >= 5) {
      improvements.push('Stable daily plan adherence with minimal schedule shifts');
    }

    let summary = 'Weekly execution was stable with consistent task progress.';
    if (direction === 'UP') {
      summary = `Productive week! Task completion increased to ${currentRate}%.`;
    } else if (direction === 'DOWN') {
      summary = `Completion rate dropped to ${currentRate}%. Replan workload to recover momentum.`;
    } else if (replanCount >= 3) {
      summary = 'Frequent daily replans suggest initial estimates are exceeding realistic capacity.';
    }

    return {
      timeframe,
      completionTrend: {
        currentWeek: currentRate,
        previousWeek: prevRate,
        direction,
      },
      overdueTrend: {
        count: overdueCount,
        isClustered: overdueCount >= 3,
      },
      planningTrend: {
        averageDailyMinutes: avgDailyMins,
        replanFrequency: replanCount,
      },
      strongestDay,
      weakestDay,
      recurringIssues,
      improvements,
      summary,
      signals,
      recommendations,
    };
  }
}
