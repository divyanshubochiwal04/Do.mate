import { Task } from './task.js';

export interface ExecutionContext {
  date: string;
  currentTime: string; // HH:mm
  productiveWindowStart: string; // e.g. "08:00"
  productiveWindowEnd: string; // e.g. "22:00"
  remainingDayMinutes: number;
  availablePlanningCapacityMinutes: number;
  executionBufferRatio: number; // e.g. 0.75
  totalPlannedMinutes: number;
  completedMinutes: number;
  remainingEstimatedMinutes: number;
  completedTaskIds: string[];
  activeTaskIds: string[];
  pendingTaskIds: string[];
  blockedTaskIds: string[];
  overdueTaskIds: string[];
  replanCount: number;
}

export enum TaskEligibilityStatus {
  ELIGIBLE = 'ELIGIBLE',
  BLOCKED = 'BLOCKED',
  COMPLETED = 'COMPLETED',
  DEFERRED = 'DEFERRED',
  OVERDUE = 'OVERDUE',
  UNSCHEDULED = 'UNSCHEDULED',
  INVALID = 'INVALID',
}

export interface TaskEligibilityResult {
  taskId: string;
  eligible: boolean;
  status: TaskEligibilityStatus;
  reason?: string;
}

export enum PriorityFactorType {
  URGENT_PRIORITY = 'URGENT_PRIORITY',
  HIGH_PRIORITY = 'HIGH_PRIORITY',
  MEDIUM_PRIORITY = 'MEDIUM_PRIORITY',
  LOW_PRIORITY = 'LOW_PRIORITY',
  OVERDUE = 'OVERDUE',
  DUE_TODAY = 'DUE_TODAY',
  DUE_TOMORROW = 'DUE_TOMORROW',
  BLOCKS_OTHERS = 'BLOCKS_OTHERS',
  UNBLOCKS_CRITICAL_CHAIN = 'UNBLOCKS_CRITICAL_CHAIN',
  CARRYOVER = 'CARRYOVER',
  CURRENTLY_SCHEDULED = 'CURRENTLY_SCHEDULED',
  EFFORT_FIT_BONUS = 'EFFORT_FIT_BONUS',
  REPEATED_POSTPONEMENT = 'REPEATED_POSTPONEMENT',
}

export interface ScoreFactor {
  factor: PriorityFactorType;
  contribution: number;
  explanation: string;
}

export interface TaskPriorityScore {
  taskId: string;
  totalScore: number;
  factors: ScoreFactor[];
}

export interface ScoredOrderedTask {
  task: Task;
  score: TaskPriorityScore;
  executionOrder: number;
  isBlocker: boolean;
  unblocksTaskIds: string[];
  estimatedMinutes: number;
}

export enum ScheduleDriftSignalType {
  BEHIND_SCHEDULE = 'BEHIND_SCHEDULE',
  CAPACITY_EXCEEDED = 'CAPACITY_EXCEEDED',
  NEW_PRIORITY_CONFLICT = 'NEW_PRIORITY_CONFLICT',
  BLOCKER_DISRUPTION = 'BLOCKER_DISRUPTION',
  REPLAN_FATIGUE = 'REPLAN_FATIGUE',
}

export interface ScheduleDriftSignal {
  type: ScheduleDriftSignalType;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  explanation: string;
  metrics?: Record<string, number | string>;
}

export interface PlanSimulationResult {
  capacityMinutes: number;
  totalWorkMinutes: number;
  selectedTaskIds: string[];
  deferredTaskIds: string[];
  blockedTaskIds: string[];
  overloadMinutes: number;
  utilizationPercentage: number;
  confidence: number;
  rationale: string[];
}

export enum RecoveryStrategyType {
  FOCUS_CORE_WORK = 'FOCUS_CORE_WORK',
  REDUCE_SCOPE = 'REDUCE_SCOPE',
  MOVE_LOW_PRIORITY = 'MOVE_LOW_PRIORITY',
  UNBLOCK_FIRST = 'UNBLOCK_FIRST',
  CARRYOVER_STRATEGICALLY = 'CARRYOVER_STRATEGICALLY',
  REPLAN_TOMORROW = 'REPLAN_TOMORROW',
  MAINTAIN_PACE = 'MAINTAIN_PACE',
}

export interface RecoveryStrategy {
  type: RecoveryStrategyType;
  title: string;
  explanation: string;
  steps: string[];
  recommendedTaskIdsToKeep: string[];
  recommendedTaskIdsToDefer: string[];
}

export enum CarryoverActionType {
  CARRY_FORWARD = 'CARRY_FORWARD',
  KEEP_UNSCHEDULED = 'KEEP_UNSCHEDULED',
  RECOMMEND_DEFER = 'RECOMMEND_DEFER',
  FLAG_FOR_REVIEW = 'FLAG_FOR_REVIEW',
  KEEP_BLOCKED = 'KEEP_BLOCKED',
}

export interface TaskCarryoverDecision {
  taskId: string;
  action: CarryoverActionType;
  reason: string;
  targetDate?: string;
}

export enum PlanChangeType {
  KEEP_TODAY = 'KEEP_TODAY',
  MOVE_OUT_OF_TODAY = 'MOVE_OUT_OF_TODAY',
  ADD_TO_TODAY = 'ADD_TO_TODAY',
  REORDER = 'REORDER',
  FLAG_BLOCKED = 'FLAG_BLOCKED',
}

export interface PlanChangeItem {
  taskId: string;
  taskTitle: string;
  type: PlanChangeType;
  reason: string;
  previousOrder?: number;
  newOrder?: number;
}

export interface AdaptivePlanDiff {
  keptTaskIds: string[];
  movedOutTaskIds: string[];
  newlyAddedTaskIds: string[];
  reorderedTaskIds: string[];
  blockedTaskIds: string[];
  previousTotalMinutes: number;
  proposedTotalMinutes: number;
  netMinutesSaved: number;
}

export enum ProposalTriggerType {
  MANUAL = 'MANUAL',
  BEHIND_SCHEDULE = 'BEHIND_SCHEDULE',
  NEW_TASK = 'NEW_TASK',
  TASK_COMPLETED = 'TASK_COMPLETED',
  BLOCKER = 'BLOCKER',
  END_OF_DAY = 'END_OF_DAY',
}

export interface AdaptivePlanProposal {
  proposalId: string;
  date: string;
  stateFingerprint: string;
  trigger: {
    type: ProposalTriggerType;
    reason?: string;
  };
  currentPlan: {
    taskIds: string[];
    remainingMinutes: number;
  };
  proposedPlan: {
    orderedTaskIds: string[];
    selectedTaskIds: string[];
    deferredTaskIds: string[];
    blockedTaskIds: string[];
    totalEstimatedMinutes: number;
  };
  changes: PlanChangeItem[];
  diff: AdaptivePlanDiff;
  recoveryStrategy: RecoveryStrategy;
  healthImpact: {
    previousScore: number;
    projectedScore: number;
  };
  rationale: string[];
  requiresApproval: boolean;
  createdAt: string;
}

export interface NextBestActionResponse {
  task: Task | null;
  rationale: string;
  estimatedMinutes: number;
  unblocksCount: number;
  score: number;
  actionPayload: {
    action: 'START_FOCUS_ON_TASK';
    taskId?: string;
    recommendedDurationMinutes?: number;
  };
}

export interface TodayAssessmentResponse {
  context: ExecutionContext;
  driftSignals: ScheduleDriftSignal[];
  nextBestAction: NextBestActionResponse;
  executionOrder: ScoredOrderedTask[];
  simulation: PlanSimulationResult;
  proposal: AdaptivePlanProposal | null;
}
