import {
  ExecutionContext,
  PlanSimulationResult,
  ProposalTriggerType,
  RecoveryStrategy,
  ScheduleDriftSignal,
  ScoredOrderedTask,
  Task,
} from '@domate/types';

export interface PlanBuilderInput {
  date: string;
  context: ExecutionContext;
  currentPlannedTasks: Task[];
  allActiveTasks: Task[];
  orderedTasks: ScoredOrderedTask[];
  simulation: PlanSimulationResult;
  driftSignals: ScheduleDriftSignal[];
  recoveryStrategy: RecoveryStrategy;
  trigger?: ProposalTriggerType;
  triggerReason?: string;
}
