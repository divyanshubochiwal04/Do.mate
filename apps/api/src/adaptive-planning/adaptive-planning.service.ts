import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  AdaptivePlanProposal,
  NextBestActionResponse,
  ProposalTriggerType,
  ScoredOrderedTask,
  Task,
  TaskPriorityScore,
  TaskStatus,
  TodayAssessmentResponse,
} from '@domate/types';
import { ExecutionContextAnalyzer } from './analyzers/execution-context.analyzer';
import { ScheduleDriftAnalyzer } from './analyzers/schedule-drift.analyzer';
import { TaskEligibilityFilter } from './ranking/task-eligibility';
import { TaskPriorityScorer } from './ranking/task-priority-scorer';
import { ExecutionOrderService } from './ranking/execution-order.service';
import { TaskDependencyInfo } from './ranking/ranking.types';
import { PlanSimulatorService } from './simulation/plan-simulator.service';
import { RecoveryPlanService } from './recovery/recovery-plan.service';
import { CarryoverPlannerService } from './recovery/carryover-planner.service';
import { AdaptivePlanBuilderService } from './proposals/adaptive-plan-builder.service';
import {
  ApplyAdaptivePlanProposalDto,
  CreateAdaptivePlanProposalDto,
} from '@domate/contracts';

interface CachedProposal {
  proposal: AdaptivePlanProposal;
  userId: string;
}

@Injectable()
export class AdaptivePlanningService {
  // In-memory proposal storage with TTL eviction
  private readonly proposals = new Map<string, CachedProposal>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly contextAnalyzer: ExecutionContextAnalyzer,
    private readonly driftAnalyzer: ScheduleDriftAnalyzer,
    private readonly priorityScorer: TaskPriorityScorer,
    private readonly orderEngine: ExecutionOrderService,
    private readonly simulator: PlanSimulatorService,
    private readonly recoveryService: RecoveryPlanService,
    private readonly carryoverPlanner: CarryoverPlannerService,
    private readonly planBuilder: AdaptivePlanBuilderService
  ) {}

  /**
   * Evaluates today's execution state and produces a comprehensive assessment with next best action and proposal.
   */
  async getTodayAssessment(userId: string, targetDateStr?: string): Promise<TodayAssessmentResponse> {
    const todayStr = targetDateStr || new Date().toISOString().split('T')[0]!;
    const startOfDay = new Date(`${todayStr}T00:00:00.000Z`);

    // 1. Fetch user data
    const [dayPlan, allTasks, overdueTasks, allDependencies] = await Promise.all([
      this.prisma.dayPlan.findUnique({
        where: { userId_date: { userId, date: todayStr } },
        include: {
          items: {
            include: { task: true },
            orderBy: { order: 'asc' },
          },
        },
      }),
      this.prisma.task.findMany({
        where: { userId },
        orderBy: { priority: 'desc' },
      }),
      this.prisma.task.findMany({
        where: {
          userId,
          status: { not: TaskStatus.COMPLETED },
          dueDate: { lt: startOfDay },
        },
      }),
      this.prisma.taskDependency.findMany({
        where: {
          sourceTask: { userId },
        },
      }),
    ]);

    const plannedTasks: Task[] = dayPlan?.items.map((i) => i.task as unknown as Task) || [];
    const activeTasks = allTasks.filter((t) => t.status !== TaskStatus.COMPLETED) as unknown as Task[];

    // 2. Build Execution Context
    const context = this.contextAnalyzer.analyze({
      date: todayStr,
      tasks: allTasks as unknown as Task[],
      plannedTasks,
      overdueTasks: overdueTasks as unknown as Task[],
      replanCount: 0,
    });

    // 3. Evaluate Drift Signals
    const driftSignals = this.driftAnalyzer.analyze({
      context,
      plannedTasks,
      allActiveTasks: activeTasks,
    });

    // 4. Filter Eligibility & Score Tasks
    const eligibleTasks: Task[] = [];
    const scores = new Map<string, TaskPriorityScore>();
    const plannedSet = new Set(plannedTasks.map((t) => t.id));
    const overdueSet = new Set(overdueTasks.map((t) => t.id));

    // Map dependency relations
    const depMap = new Map<string, TaskDependencyInfo>();
    for (const d of allDependencies) {
      // source blocks target
      const srcEntry = depMap.get(d.sourceTaskId) || { taskId: d.sourceTaskId, blockedByTaskIds: [], blocksTaskIds: [] };
      srcEntry.blocksTaskIds.push(d.targetTaskId);
      depMap.set(d.sourceTaskId, srcEntry);

      const tgtEntry = depMap.get(d.targetTaskId) || { taskId: d.targetTaskId, blockedByTaskIds: [], blocksTaskIds: [] };
      tgtEntry.blockedByTaskIds.push(d.sourceTaskId);
      depMap.set(d.targetTaskId, tgtEntry);
    }

    const tomorrowStr = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]!;

    for (const task of activeTasks) {
      const eligibility = TaskEligibilityFilter.evaluate(task, userId);
      if (eligibility.eligible) {
        eligibleTasks.push(task);
      }

      const depInfo = depMap.get(task.id);
      const isDueToday = task.dueDate ? new Date(task.dueDate).toISOString().startsWith(todayStr) : false;
      const isDueTomorrow = task.dueDate ? new Date(task.dueDate).toISOString().startsWith(tomorrowStr) : false;

      const score = this.priorityScorer.score({
        task,
        isCurrentlyScheduled: plannedSet.has(task.id),
        isOverdue: overdueSet.has(task.id),
        isDueToday,
        isDueTomorrow,
        blocksOtherTasksCount: depInfo?.blocksTaskIds.length || 0,
        unblocksCriticalCount: 0,
        isCarryover: false,
        remainingCapacityMinutes: context.availablePlanningCapacityMinutes,
      });

      scores.set(task.id, score);
    }

    // 5. Compute Execution Order
    const depList = Array.from(depMap.values());
    const executionOrder = this.orderEngine.computeOrder({
      tasks: eligibleTasks,
      scores,
      dependencies: depList,
    });

    // 6. Capacity Simulation
    const simulation = this.simulator.simulate({
      orderedTasks: executionOrder,
      availableCapacityMinutes: context.availablePlanningCapacityMinutes,
    });

    // 7. Recovery Strategy
    const recoveryStrategy = this.recoveryService.determineStrategy({
      driftSignals,
      simulation,
      orderedTasks: executionOrder,
    });

    // 8. Build Next Best Action
    const topReadyCandidate: ScoredOrderedTask | undefined = executionOrder.find(
      (o) => !o.task.isBlocked && simulation.selectedTaskIds.includes(o.task.id)
    ) || executionOrder[0];

    const nextBestAction: NextBestActionResponse = {
      task: topReadyCandidate?.task || null,
      rationale: topReadyCandidate
        ? topReadyCandidate.isBlocker
          ? `Top priority action: "${topReadyCandidate.task.title}" unblocks ${topReadyCandidate.unblocksTaskIds.length} dependent task(s).`
          : `Highest impact actionable task matching current capacity.`
        : 'All tasks completed or no eligible tasks scheduled.',
      estimatedMinutes: topReadyCandidate?.estimatedMinutes || 30,
      unblocksCount: topReadyCandidate?.unblocksTaskIds.length || 0,
      score: topReadyCandidate?.score.totalScore || 0,
      actionPayload: {
        action: 'START_FOCUS_ON_TASK',
        taskId: topReadyCandidate?.task.id,
        recommendedDurationMinutes: topReadyCandidate?.estimatedMinutes || 30,
      },
    };

    // 9. Build Adaptive Proposal
    const proposal = this.planBuilder.buildProposal({
      date: todayStr,
      context,
      currentPlannedTasks: plannedTasks,
      allActiveTasks: activeTasks,
      orderedTasks: executionOrder,
      simulation,
      driftSignals,
      recoveryStrategy,
      trigger: ProposalTriggerType.MANUAL,
    });

    this.proposals.set(proposal.proposalId, { proposal, userId });

    return {
      context,
      driftSignals,
      nextBestAction,
      executionOrder,
      simulation,
      proposal,
    };
  }

  /**
   * Generates a proposal explicitly without any mutations.
   */
  async createProposal(userId: string, dto: CreateAdaptivePlanProposalDto): Promise<AdaptivePlanProposal> {
    const assessment = await this.getTodayAssessment(userId, dto.date);
    if (!assessment.proposal) {
      throw new NotFoundException('Could not generate plan proposal');
    }
    return assessment.proposal;
  }

  /**
   * Applies the proposal only after verifying fingerprint freshness.
   */
  async applyProposal(userId: string, dto: ApplyAdaptivePlanProposalDto) {
    const cached = this.proposals.get(dto.proposalId);
    if (!cached || cached.userId !== userId) {
      throw new NotFoundException('Proposal not found or access denied');
    }

    const { proposal } = cached;

    // 1. Fetch live database state for freshness check
    const [allTasks, dayPlan] = await Promise.all([
      this.prisma.task.findMany({
        where: { userId, status: { not: TaskStatus.COMPLETED } },
      }),
      this.prisma.dayPlan.findUnique({
        where: { userId_date: { userId, date: proposal.date } },
        include: { items: { include: { task: true } } },
      }),
    ]);

    const livePlanned = dayPlan?.items.map((i) => i.task) || [];
    const currentFingerprint = this.planBuilder.generateFingerprint(allTasks, livePlanned);

    // 2. Staleness Verification Guard
    if (currentFingerprint !== proposal.stateFingerprint) {
      throw new ConflictException('ADAPTIVE_PLAN_STALE');
    }

    // 3. Atomically update DayPlan
    const targetTaskIds = proposal.proposedPlan.selectedTaskIds;
    const targetTasks = allTasks.filter((t) => targetTaskIds.includes(t.id));

    const totalMinutes = targetTasks.reduce((sum, t) => sum + (t.estimatedDurationMinutes || 30), 0);

    const updatedPlan = await this.prisma.$transaction(async (tx) => {
      // Upsert day plan
      const plan = await tx.dayPlan.upsert({
        where: { userId_date: { userId, date: proposal.date } },
        create: {
          userId,
          date: proposal.date,
          totalPlannedMinutes: totalMinutes,
        },
        update: {
          totalPlannedMinutes: totalMinutes,
        },
      });

      // Clear existing items and insert new ordered items
      await tx.dayPlanItem.deleteMany({
        where: { planId: plan.id },
      });

      if (targetTaskIds.length > 0) {
        await tx.dayPlanItem.createMany({
          data: targetTaskIds.map((taskId, index) => ({
            planId: plan.id,
            taskId,
            order: index + 1,
            estimatedMinutes: targetTasks.find((t) => t.id === taskId)?.estimatedDurationMinutes || 30,
          })),
        });
      }

      return tx.dayPlan.findUnique({
        where: { id: plan.id },
        include: { items: { include: { task: true }, orderBy: { order: 'asc' } } },
      });
    });

    // Invalidate proposal
    this.proposals.delete(dto.proposalId);

    return {
      success: true,
      message: 'Adaptive plan applied successfully',
      dayPlan: updatedPlan,
    };
  }

  /**
   * Helper for Carryover Planning
   */
  async planCarryover(userId: string, targetTomorrowDateStr: string) {
    const activeTasks = await this.prisma.task.findMany({
      where: { userId, status: { not: TaskStatus.COMPLETED } },
    });
    return this.carryoverPlanner.planCarryover(activeTasks as unknown as Task[], targetTomorrowDateStr);
  }
}
