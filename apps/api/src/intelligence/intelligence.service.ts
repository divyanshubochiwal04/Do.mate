import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  DailyIntelligenceResponse,
  IntelligenceSignal,
  Task,
  TaskStatus,
  WeeklyIntelligenceResponse,
} from '@domate/types';
import { WorkloadAnalyzer } from './analyzers/workload.analyzer';
import { PriorityAnalyzer } from './analyzers/priority.analyzer';
import { ExecutionAnalyzer } from './analyzers/execution.analyzer';
import { OverdueAnalyzer } from './analyzers/overdue.analyzer';
import { ScheduleHealthAnalyzer } from './analyzers/schedule-health.analyzer';
import { ConsistencyAnalyzer } from './analyzers/consistency.analyzer';
import { RecommendationEngineService } from './recommendation/recommendation-engine.service';
import { DailyInsightsService } from './reports/daily-insights.service';
import { WeeklyInsightsService } from './reports/weekly-insights.service';

@Injectable()
export class IntelligenceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workloadAnalyzer: WorkloadAnalyzer,
    private readonly priorityAnalyzer: PriorityAnalyzer,
    private readonly executionAnalyzer: ExecutionAnalyzer,
    private readonly overdueAnalyzer: OverdueAnalyzer,
    private readonly scheduleHealthAnalyzer: ScheduleHealthAnalyzer,
    private readonly consistencyAnalyzer: ConsistencyAnalyzer,
    private readonly recommendationEngine: RecommendationEngineService,
    private readonly dailyInsights: DailyInsightsService,
    private readonly weeklyInsights: WeeklyInsightsService
  ) {}

  /**
   * Generates comprehensive daily intelligence for the specified user and date.
   */
  async getDailyIntelligence(userId: string, targetDateStr?: string): Promise<DailyIntelligenceResponse> {
    const today = new Date();
    const date = targetDateStr || today.toISOString().split('T')[0]!;

    const startOfDay = new Date(`${date}T00:00:00.000Z`);

    // 1. Fetch user's day plan for the date
    const dayPlan = await this.prisma.dayPlan.findUnique({
      where: { userId_date: { userId, date } },
      include: {
        items: {
          include: { task: true },
          orderBy: { order: 'asc' },
        },
      },
    });

    // 2. Fetch all active tasks & overdue tasks
    const [allActiveTasks, overdueTasks] = await Promise.all([
      this.prisma.task.findMany({
        where: {
          userId,
          status: { not: TaskStatus.COMPLETED },
        },
        orderBy: { priority: 'desc' },
      }),
      this.prisma.task.findMany({
        where: {
          userId,
          status: { not: TaskStatus.COMPLETED },
          dueDate: { lt: startOfDay },
        },
      }),
    ]);

    // 3. Compute planned tasks and minutes
    const plannedTasks: Task[] = dayPlan?.items.map((i) => i.task as unknown as Task) || (allActiveTasks as unknown as Task[]);
    let plannedMinutes = dayPlan?.totalPlannedMinutes || 0;

    if (plannedMinutes === 0) {
      plannedMinutes = plannedTasks.reduce((acc, t) => acc + (t.estimatedDurationMinutes || 30), 0);
    }

    const completedMinutes = dayPlan?.totalCompletedMinutes || 0;
    const completedCount = dayPlan?.items.filter((i) => i.status === 'COMPLETED').length || 0;

    // 4. Run Modular Analyzers
    const signals: IntelligenceSignal[] = [];

    // A. Workload Analysis
    signals.push(
      ...this.workloadAnalyzer.analyze({
        tasks: plannedTasks,
        plannedMinutes,
        availableCapacityMinutes: 420,
      })
    );

    // B. Priority Analysis
    signals.push(
      ...this.priorityAnalyzer.analyze({
        tasks: plannedTasks,
      })
    );

    // C. Execution Analysis
    signals.push(
      ...this.executionAnalyzer.analyze({
        tasks: plannedTasks,
        completedCount,
        totalPlannedCount: plannedTasks.length,
      })
    );

    // D. Overdue Analysis
    signals.push(
      ...this.overdueAnalyzer.analyze({
        overdueTasks: overdueTasks as unknown as Task[],
      })
    );

    // E. Schedule Health
    const health = this.scheduleHealthAnalyzer.analyze({
      plannedTasks,
      totalPlannedMinutes: plannedMinutes,
      completedMinutes,
      capacityMinutes: 420,
      overdueTasksCount: overdueTasks.length,
      replanCount: 0,
    });

    // 5. Generate Recommendations
    const recommendations = this.recommendationEngine.generateRecommendations(signals, 3);

    // 6. Build Daily Synthesis
    return this.dailyInsights.buildDailyResponse(date, health, signals, recommendations);
  }

  /**
   * Generates 7-day weekly intelligence report.
   */
  async getWeeklyIntelligence(userId: string, targetDateStr?: string): Promise<WeeklyIntelligenceResponse> {
    const now = targetDateStr ? new Date(`${targetDateStr}T00:00:00.000Z`) : new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    const [currentWeekTasks, previousWeekTasks, overdueTasks] = await Promise.all([
      this.prisma.task.findMany({
        where: {
          userId,
          createdAt: { gte: sevenDaysAgo, lte: now },
        },
      }),
      this.prisma.task.findMany({
        where: {
          userId,
          createdAt: { gte: fourteenDaysAgo, lt: sevenDaysAgo },
        },
      }),
      this.prisma.task.findMany({
        where: {
          userId,
          status: { not: TaskStatus.COMPLETED },
          dueDate: { lt: now },
        },
      }),
    ]);

    const currentWeekCompleted = currentWeekTasks.filter((t) => t.status === TaskStatus.COMPLETED).length;
    const previousWeekCompleted = previousWeekTasks.filter((t) => t.status === TaskStatus.COMPLETED).length;

    // Consistency analysis
    const consistencySignals = this.consistencyAnalyzer.analyze({
      currentWeekCompleted,
      currentWeekPlanned: currentWeekTasks.length,
      previousWeekCompleted,
      previousWeekPlanned: previousWeekTasks.length,
    });

    const recommendations = this.recommendationEngine.generateRecommendations(consistencySignals, 3);

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayStats = dayNames.map((name) => ({
      date: name,
      dayName: name,
      completed: 0,
      total: 0,
    }));

    for (const t of currentWeekTasks) {
      const dayIdx = new Date(t.createdAt).getDay();
      const slot = dayStats[dayIdx];
      if (slot) {
        slot.total += 1;
        if (t.status === TaskStatus.COMPLETED) {
          slot.completed += 1;
        }
      }
    }

    return this.weeklyInsights.buildWeeklyResponse({
      timeframe: `Week of ${sevenDaysAgo.toISOString().split('T')[0]}`,
      currentWeekCompleted,
      currentWeekPlanned: currentWeekTasks.length,
      previousWeekCompleted,
      previousWeekPlanned: previousWeekTasks.length,
      overdueCount: overdueTasks.length,
      dailyMinutes: [360, 420, 300, 390, 410],
      replanCount: 1,
      dayStats,
      signals: consistencySignals,
      recommendations,
    });
  }
}
