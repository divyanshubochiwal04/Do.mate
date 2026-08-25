import { describe, it, expect } from 'vitest';
import { ExecutionContextAnalyzer } from '../analyzers/execution-context.analyzer';
import { ScheduleDriftAnalyzer } from '../analyzers/schedule-drift.analyzer';
import { TaskEligibilityFilter } from '../ranking/task-eligibility';
import { TaskPriorityScorer } from '../ranking/task-priority-scorer';
import { ExecutionOrderService } from '../ranking/execution-order.service';
import { PlanSimulatorService } from '../simulation/plan-simulator.service';
import { RecoveryPlanService } from '../recovery/recovery-plan.service';
import { CarryoverPlannerService } from '../recovery/carryover-planner.service';
import { AdaptivePlanDiffService } from '../proposals/adaptive-plan-diff.service';
import { AdaptivePlanBuilderService } from '../proposals/adaptive-plan-builder.service';
import {
  CarryoverActionType,
  PlanChangeType,
  PriorityFactorType,
  RecoveryStrategyType,
  ScheduleDriftSignalType,
  Task,
  TaskEligibilityStatus,
  TaskPriority,
  TaskStatus,
} from '@domate/types';

describe('Phase 9 Adaptive Planning Unit Tests', () => {
  const contextAnalyzer = new ExecutionContextAnalyzer();
  const driftAnalyzer = new ScheduleDriftAnalyzer();
  const priorityScorer = new TaskPriorityScorer();
  const orderEngine = new ExecutionOrderService();
  const simulator = new PlanSimulatorService();
  const recoveryService = new RecoveryPlanService();
  const carryoverPlanner = new CarryoverPlannerService();
  const diffService = new AdaptivePlanDiffService();
  const planBuilder = new AdaptivePlanBuilderService(diffService);

  const createDummyTask = (
    id: string,
    priority: TaskPriority,
    isBlocked = false,
    est = 60,
    userId = 'user-1'
  ): Task => ({
    id,
    userId,
    title: `Task ${id}`,
    status: isBlocked ? TaskStatus.BLOCKED : TaskStatus.TODO,
    priority,
    isBlocked,
    tags: [],
    labels: [],
    estimatedDurationMinutes: est,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  describe('ExecutionContextAnalyzer', () => {
    it('calculates deterministic remaining capacity at 16:00 (window 08:00-22:00, buffer 0.75)', () => {
      const context = contextAnalyzer.analyze({
        date: '2026-08-26',
        tasks: [createDummyTask('1', TaskPriority.HIGH)],
        plannedTasks: [createDummyTask('1', TaskPriority.HIGH)],
        overdueTasks: [],
        currentTimeStr: '16:00',
        windowStart: '08:00',
        windowEnd: '22:00',
        bufferRatio: 0.75,
      });

      // 16:00 to 22:00 = 6 hours = 360 mins. Buffered = 360 * 0.75 = 270 mins.
      expect(context.remainingDayMinutes).toBe(360);
      expect(context.availablePlanningCapacityMinutes).toBe(270);
    });
  });

  describe('TaskEligibilityFilter', () => {
    it('rejects cross-user, completed, and blocked tasks with explicit reasons', () => {
      const crossUser = createDummyTask('1', TaskPriority.HIGH, false, 60, 'user-2');
      const completed = { ...createDummyTask('2', TaskPriority.HIGH), status: TaskStatus.COMPLETED };
      const blocked = createDummyTask('3', TaskPriority.HIGH, true);
      const eligible = createDummyTask('4', TaskPriority.HIGH, false);

      expect(TaskEligibilityFilter.evaluate(crossUser, 'user-1').status).toBe(TaskEligibilityStatus.INVALID);
      expect(TaskEligibilityFilter.evaluate(completed, 'user-1').status).toBe(TaskEligibilityStatus.COMPLETED);
      expect(TaskEligibilityFilter.evaluate(blocked, 'user-1').status).toBe(TaskEligibilityStatus.BLOCKED);
      expect(TaskEligibilityFilter.evaluate(eligible, 'user-1').status).toBe(TaskEligibilityStatus.ELIGIBLE);
    });
  });

  describe('TaskPriorityScorer', () => {
    it('scores tasks deterministically and exposes explicit factors', () => {
      const task = createDummyTask('1', TaskPriority.URGENT);
      const score = priorityScorer.score({
        task,
        isCurrentlyScheduled: true,
        isOverdue: true,
        isDueToday: false,
        isDueTomorrow: false,
        blocksOtherTasksCount: 2,
        unblocksCriticalCount: 1,
        isCarryover: false,
        remainingCapacityMinutes: 180,
      });

      // Urgent (35) + Overdue (30) + Blocks others (30) + Unblocks critical (15) + Currently scheduled (10) = 120
      expect(score.totalScore).toBeGreaterThanOrEqual(100);
      expect(score.factors.some((f) => f.factor === PriorityFactorType.URGENT_PRIORITY)).toBe(true);
      expect(score.factors.some((f) => f.factor === PriorityFactorType.OVERDUE)).toBe(true);
    });
  });

  describe('ExecutionOrderService', () => {
    it('enforces dependency topological ordering (blocker precedes dependent regardless of score)', () => {
      const taskA = createDummyTask('task-a', TaskPriority.LOW); // score 5
      const taskB = createDummyTask('task-b', TaskPriority.URGENT); // score 35

      const scores = new Map([
        ['task-a', { taskId: 'task-a', totalScore: 10, factors: [] }],
        ['task-b', { taskId: 'task-b', totalScore: 80, factors: [] }],
      ]);

      // task-a blocks task-b
      const deps = [
        { taskId: 'task-a', blockedByTaskIds: [], blocksTaskIds: ['task-b'] },
        { taskId: 'task-b', blockedByTaskIds: ['task-a'], blocksTaskIds: [] },
      ];

      const ordered = orderEngine.computeOrder({
        tasks: [taskB, taskA],
        scores,
        dependencies: deps,
      });

      expect(ordered[0]?.task.id).toBe('task-a');
      expect(ordered[1]?.task.id).toBe('task-b');
      expect(ordered[0]?.isBlocker).toBe(true);
    });
  });

  describe('PlanSimulatorService', () => {
    it('allocates tasks up to capacity and defers overflow work', () => {
      const t1 = createDummyTask('1', TaskPriority.HIGH, false, 120);
      const t2 = createDummyTask('2', TaskPriority.MEDIUM, false, 100);
      const t3 = createDummyTask('3', TaskPriority.LOW, false, 90);

      const ordered = [
        { task: t1, score: { taskId: '1', totalScore: 50, factors: [] }, executionOrder: 1, isBlocker: false, unblocksTaskIds: [], estimatedMinutes: 120 },
        { task: t2, score: { taskId: '2', totalScore: 40, factors: [] }, executionOrder: 2, isBlocker: false, unblocksTaskIds: [], estimatedMinutes: 100 },
        { task: t3, score: { taskId: '3', totalScore: 20, factors: [] }, executionOrder: 3, isBlocker: false, unblocksTaskIds: [], estimatedMinutes: 90 },
      ];

      const sim = simulator.simulate({
        orderedTasks: ordered,
        availableCapacityMinutes: 240,
      });

      // 120 + 100 = 220 <= 240 -> selected: 1, 2. 90 exceeds 240 -> deferred: 3.
      expect(sim.selectedTaskIds).toEqual(['1', '2']);
      expect(sim.deferredTaskIds).toEqual(['3']);
      expect(sim.overloadMinutes).toBe(70); // 310 - 240 = 70
    });
  });

  describe('RecoveryPlanService', () => {
    it('selects REDUCE_SCOPE when capacity is exceeded', () => {
      const strategy = recoveryService.determineStrategy({
        driftSignals: [
          { type: ScheduleDriftSignalType.BEHIND_SCHEDULE, severity: 'HIGH', explanation: 'Behind' },
        ],
        simulation: {
          capacityMinutes: 180,
          totalWorkMinutes: 300,
          selectedTaskIds: ['1'],
          deferredTaskIds: ['2', '3'],
          blockedTaskIds: [],
          overloadMinutes: 120,
          utilizationPercentage: 100,
          confidence: 0.8,
          rationale: [],
        },
        orderedTasks: [],
      });

      expect(strategy.type).toBe(RecoveryStrategyType.REDUCE_SCOPE);
      expect(strategy.steps.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('AdaptivePlanDiffService', () => {
    it('computes diff and explicit change items accurately', () => {
      const t1 = createDummyTask('1', TaskPriority.HIGH, false, 60);
      const t2 = createDummyTask('2', TaskPriority.LOW, false, 60);
      const t3 = createDummyTask('3', TaskPriority.URGENT, false, 60);

      const currentPlanned = [t1, t2];
      const selected = [
        { task: t3, score: { taskId: '3', totalScore: 80, factors: [] }, executionOrder: 1, isBlocker: false, unblocksTaskIds: [], estimatedMinutes: 60 },
        { task: t1, score: { taskId: '1', totalScore: 50, factors: [] }, executionOrder: 2, isBlocker: false, unblocksTaskIds: [], estimatedMinutes: 60 },
      ];
      const deferred = [
        { task: t2, score: { taskId: '2', totalScore: 20, factors: [] }, executionOrder: 3, isBlocker: false, unblocksTaskIds: [], estimatedMinutes: 60 },
      ];

      const { diff, changes } = diffService.computeDiff({
        currentPlannedTasks: currentPlanned,
        selectedOrderedTasks: selected,
        deferredTasks: deferred,
        blockedTasks: [],
      });

      expect(diff.keptTaskIds).toEqual(['1']);
      expect(diff.movedOutTaskIds).toEqual(['2']);
      expect(diff.newlyAddedTaskIds).toEqual(['3']);
      expect(changes.some((c) => c.type === PlanChangeType.MOVE_OUT_OF_TODAY)).toBe(true);
    });
  });

  describe('ScheduleDriftAnalyzer', () => {
    it('detects BEHIND_SCHEDULE and BLOCKER_DISRUPTION signals', () => {
      const ctx = contextAnalyzer.analyze({
        date: '2026-08-26',
        tasks: [createDummyTask('1', TaskPriority.HIGH, false, 300)],
        plannedTasks: [createDummyTask('1', TaskPriority.HIGH, false, 300)],
        overdueTasks: [],
        currentTimeStr: '20:00', // 2 hours = 120m left, buffered = 90m
        windowStart: '08:00',
        windowEnd: '22:00',
        bufferRatio: 0.75,
      });

      const signals = driftAnalyzer.analyze({
        context: ctx,
        plannedTasks: [createDummyTask('1', TaskPriority.HIGH, true, 300)],
        allActiveTasks: [createDummyTask('1', TaskPriority.HIGH, true, 300)],
      });

      expect(signals.some((s) => s.type === ScheduleDriftSignalType.BEHIND_SCHEDULE)).toBe(true);
      expect(signals.some((s) => s.type === ScheduleDriftSignalType.BLOCKER_DISRUPTION)).toBe(true);
    });
  });

  describe('AdaptivePlanBuilderService', () => {
    it('builds a full proposal with deterministic state fingerprint', () => {
      const t1 = createDummyTask('1', TaskPriority.HIGH, false, 60);
      const ctx = contextAnalyzer.analyze({
        date: '2026-08-26',
        tasks: [t1],
        plannedTasks: [t1],
        overdueTasks: [],
        currentTimeStr: '10:00',
      });

      const ordered = [
        { task: t1, score: { taskId: '1', totalScore: 50, factors: [] }, executionOrder: 1, isBlocker: false, unblocksTaskIds: [], estimatedMinutes: 60 },
      ];

      const sim = simulator.simulate({ orderedTasks: ordered, availableCapacityMinutes: 200 });
      const strategy = recoveryService.determineStrategy({ driftSignals: [], simulation: sim, orderedTasks: ordered });

      const proposal = planBuilder.buildProposal({
        date: '2026-08-26',
        context: ctx,
        currentPlannedTasks: [t1],
        allActiveTasks: [t1],
        orderedTasks: ordered,
        simulation: sim,
        driftSignals: [],
        recoveryStrategy: strategy,
      });

      expect(proposal.proposalId).toBeDefined();
      expect(proposal.stateFingerprint).toBeDefined();
      expect(proposal.requiresApproval).toBe(true);
      expect(proposal.proposedPlan.selectedTaskIds).toEqual(['1']);
    });
  });

  describe('CarryoverPlannerService', () => {
    it('quarantines blocked tasks and carries forward urgent items for tomorrow', () => {
      const urgent = createDummyTask('1', TaskPriority.URGENT);
      const blocked = createDummyTask('2', TaskPriority.HIGH, true);
      const low = createDummyTask('3', TaskPriority.LOW);

      const decisions = carryoverPlanner.planCarryover([urgent, blocked, low], '2026-08-27');
      expect(decisions.find((d) => d.taskId === '1')?.action).toBe(CarryoverActionType.CARRY_FORWARD);
      expect(decisions.find((d) => d.taskId === '2')?.action).toBe(CarryoverActionType.KEEP_BLOCKED);
      expect(decisions.find((d) => d.taskId === '3')?.action).toBe(CarryoverActionType.RECOMMEND_DEFER);
    });
  });
});
