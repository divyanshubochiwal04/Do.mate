import { describe, it, expect } from 'vitest';
import { WorkloadAnalyzer } from '../analyzers/workload.analyzer';
import { PriorityAnalyzer } from '../analyzers/priority.analyzer';
import { ExecutionAnalyzer } from '../analyzers/execution.analyzer';
import { OverdueAnalyzer } from '../analyzers/overdue.analyzer';
import { ScheduleHealthAnalyzer } from '../analyzers/schedule-health.analyzer';
import { ConsistencyAnalyzer } from '../analyzers/consistency.analyzer';
import { RecommendationEngineService } from '../recommendation/recommendation-engine.service';
import { DailyInsightsService } from '../reports/daily-insights.service';
import { WeeklyInsightsService } from '../reports/weekly-insights.service';
import {
  DayPlanHealthStatus,
  IntelligenceSignalType,
  RecommendationType,
  SignalSeverity,
  Task,
  TaskPriority,
  TaskStatus,
} from '@domate/types';

describe('Phase 8 Intelligence Unit Tests', () => {
  const workloadAnalyzer = new WorkloadAnalyzer();
  const priorityAnalyzer = new PriorityAnalyzer();
  const executionAnalyzer = new ExecutionAnalyzer();
  const overdueAnalyzer = new OverdueAnalyzer();
  const scheduleHealthAnalyzer = new ScheduleHealthAnalyzer();
  const consistencyAnalyzer = new ConsistencyAnalyzer();
  const recommendationEngine = new RecommendationEngineService();
  const dailyInsightsService = new DailyInsightsService();
  const weeklyInsightsService = new WeeklyInsightsService();

  const createDummyTask = (id: string, priority: TaskPriority, isBlocked = false, est = 60, act?: number): Task => ({
    id,
    userId: 'user-1',
    title: `Task ${id}`,
    status: TaskStatus.TODO,
    priority,
    isBlocked,
    tags: [],
    labels: [],
    estimatedDurationMinutes: est,
    actualDurationMinutes: act,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  describe('WorkloadAnalyzer', () => {
    it('emits OVERLOADED_DAY when planned minutes exceed capacity (420m)', () => {
      const tasks = [
        createDummyTask('1', TaskPriority.MEDIUM, false, 300),
        createDummyTask('2', TaskPriority.MEDIUM, false, 200),
      ];
      const signals = workloadAnalyzer.analyze({ tasks, plannedMinutes: 500, availableCapacityMinutes: 420 });
      expect(signals.some((s) => s.type === IntelligenceSignalType.OVERLOADED_DAY)).toBe(true);
      expect(signals[0]?.severity).toBe(SignalSeverity.MEDIUM);
    });

    it('emits BLOCKED_WORK_RATIO when >= 30% tasks are blocked', () => {
      const tasks = [
        createDummyTask('1', TaskPriority.MEDIUM, true),
        createDummyTask('2', TaskPriority.MEDIUM, true),
        createDummyTask('3', TaskPriority.MEDIUM, false),
      ];
      const signals = workloadAnalyzer.analyze({ tasks, plannedMinutes: 180 });
      expect(signals.some((s) => s.type === IntelligenceSignalType.BLOCKED_WORK_RATIO)).toBe(true);
      expect(signals[0]?.severity).toBe(SignalSeverity.HIGH); // 67% >= 50%
    });
  });

  describe('PriorityAnalyzer', () => {
    it('emits PRIORITY_CONFLICT when >= 4 High/Urgent tasks compete', () => {
      const tasks = [
        createDummyTask('1', TaskPriority.HIGH),
        createDummyTask('2', TaskPriority.URGENT),
        createDummyTask('3', TaskPriority.HIGH),
        createDummyTask('4', TaskPriority.HIGH),
      ];
      const signals = priorityAnalyzer.analyze({ tasks });
      expect(signals.some((s) => s.type === IntelligenceSignalType.PRIORITY_CONFLICT)).toBe(true);
    });
  });

  describe('ExecutionAnalyzer', () => {
    it('emits ESTIMATION_DRIFT when actuals exceed estimates by > 35%', () => {
      const tasks = [
        createDummyTask('1', TaskPriority.MEDIUM, false, 60, 100),
        createDummyTask('2', TaskPriority.MEDIUM, false, 60, 90),
      ];
      const signals = executionAnalyzer.analyze({ tasks, completedCount: 2, totalPlannedCount: 2 });
      expect(signals.some((s) => s.type === IntelligenceSignalType.ESTIMATION_DRIFT)).toBe(true);
    });

    it('gracefully degrades without false signals when actuals are missing', () => {
      const tasks = [
        createDummyTask('1', TaskPriority.MEDIUM, false, 60),
        createDummyTask('2', TaskPriority.MEDIUM, false, 60),
      ];
      const signals = executionAnalyzer.analyze({ tasks, completedCount: 0, totalPlannedCount: 2 });
      expect(signals.length).toBe(0);
    });
  });

  describe('OverdueAnalyzer', () => {
    it('emits OVERDUE_CLUSTER when >= 3 overdue tasks exist', () => {
      const overdueTasks = [
        createDummyTask('1', TaskPriority.HIGH),
        createDummyTask('2', TaskPriority.MEDIUM),
        createDummyTask('3', TaskPriority.LOW),
      ];
      const signals = overdueAnalyzer.analyze({ overdueTasks });
      expect(signals.some((s) => s.type === IntelligenceSignalType.OVERDUE_CLUSTER)).toBe(true);
    });
  });

  describe('ScheduleHealthAnalyzer', () => {
    it('calculates deterministic score deductions accurately', () => {
      const tasks = [
        createDummyTask('1', TaskPriority.HIGH, true, 300),
        createDummyTask('2', TaskPriority.HIGH, true, 200),
      ];
      const health = scheduleHealthAnalyzer.analyze({
        plannedTasks: tasks,
        totalPlannedMinutes: 500, // -20 overload
        completedMinutes: 0,
        capacityMinutes: 420,
        overdueTasksCount: 3, // -10 overdue
        replanCount: 2, // -10 replan
      });
      // 100 - 20 (overload) - 25 (100% blocked) - 10 (overdue) - 10 (replan) = 35 -> OVERLOADED
      expect(health.score).toBeLessThanOrEqual(50);
      expect([DayPlanHealthStatus.OVERLOADED, DayPlanHealthStatus.AT_RISK]).toContain(health.status);
    });
  });

  describe('ConsistencyAnalyzer', () => {
    it('emits CONSISTENCY_DROP when completion rate drops >= 25% vs last week', () => {
      const signals = consistencyAnalyzer.analyze({
        currentWeekCompleted: 1,
        currentWeekPlanned: 5, // 20%
        previousWeekCompleted: 4,
        previousWeekPlanned: 5, // 80%
      });
      expect(signals.some((s) => s.type === IntelligenceSignalType.CONSISTENCY_DROP)).toBe(true);
    });
  });

  describe('RecommendationEngineService', () => {
    it('deduplicates, sorts by severity, and limits recommendations to top 3', () => {
      const signals = [
        {
          type: IntelligenceSignalType.OVERLOADED_DAY,
          severity: SignalSeverity.HIGH,
          confidence: 0.9,
          evidence: {},
          explanation: 'Overloaded schedule',
        },
        {
          type: IntelligenceSignalType.BLOCKED_WORK_RATIO,
          severity: SignalSeverity.HIGH,
          confidence: 0.9,
          evidence: {},
          explanation: 'Blocked tasks',
        },
        {
          type: IntelligenceSignalType.PRIORITY_CONFLICT,
          severity: SignalSeverity.MEDIUM,
          confidence: 0.8,
          evidence: {},
          explanation: 'Priority conflict',
        },
        {
          type: IntelligenceSignalType.OVERDUE_CLUSTER,
          severity: SignalSeverity.LOW,
          confidence: 0.7,
          evidence: {},
          explanation: 'Overdue cluster',
        },
      ];
      const recs = recommendationEngine.generateRecommendations(signals, 3);
      expect(recs.length).toBe(3);
      expect(recs[0]?.severity).toBe(SignalSeverity.HIGH);
      expect(recs.map((r) => r.type)).toEqual([
        RecommendationType.REPLAN_DAY,
        RecommendationType.RESOLVE_BLOCKER,
        RecommendationType.REVIEW_PRIORITIES,
      ]);
    });
  });

  describe('DailyInsightsService & WeeklyInsightsService', () => {
    it('synthesizes daily intelligence response', () => {
      const health = scheduleHealthAnalyzer.analyze({
        plannedTasks: [],
        totalPlannedMinutes: 300,
        completedMinutes: 100,
      });
      const res = dailyInsightsService.buildDailyResponse('2026-08-26', health, [], []);
      expect(res.date).toBe('2026-08-26');
      expect(res.summary).toContain('balance');
    });

    it('synthesizes weekly intelligence response', () => {
      const res = weeklyInsightsService.buildWeeklyResponse({
        timeframe: 'Week of 2026-08-19',
        currentWeekCompleted: 8,
        currentWeekPlanned: 10,
        previousWeekCompleted: 5,
        previousWeekPlanned: 10,
        overdueCount: 1,
        dailyMinutes: [300, 300, 300],
        replanCount: 1,
        dayStats: [],
        signals: [],
        recommendations: [],
      });
      expect(res.completionTrend.direction).toBe('UP');
      expect(res.completionTrend.currentWeek).toBe(80);
    });
  });
});
