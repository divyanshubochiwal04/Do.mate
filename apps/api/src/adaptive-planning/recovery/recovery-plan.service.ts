import { Injectable } from '@nestjs/common';
import {
  PlanSimulationResult,
  RecoveryStrategy,
  RecoveryStrategyType,
  ScheduleDriftSignal,
  ScheduleDriftSignalType,
  ScoredOrderedTask,
  TaskPriority,
} from '@domate/types';

export interface RecoveryPlanInput {
  driftSignals: ScheduleDriftSignal[];
  simulation: PlanSimulationResult;
  orderedTasks: ScoredOrderedTask[];
}

@Injectable()
export class RecoveryPlanService {
  determineStrategy(input: RecoveryPlanInput): RecoveryStrategy {
    const { driftSignals, simulation, orderedTasks } = input;

    const hasBlockerDisruption = driftSignals.some(
      (s) => s.type === ScheduleDriftSignalType.BLOCKER_DISRUPTION
    );
    const hasBehindSchedule = driftSignals.some(
      (s) => s.type === ScheduleDriftSignalType.BEHIND_SCHEDULE
    );
    const hasCapacityExceeded = driftSignals.some(
      (s) => s.type === ScheduleDriftSignalType.CAPACITY_EXCEEDED
    );

    // 1. UNBLOCK_FIRST Strategy
    if (hasBlockerDisruption) {
      const blockers = orderedTasks.filter((o) => o.isBlocker);
      return {
        type: RecoveryStrategyType.UNBLOCK_FIRST,
        title: 'Unblock Upstream Dependencies First',
        explanation: 'Several critical tasks are currently locked by upstream dependencies. Prioritize the prerequisite tasks first.',
        steps: [
          'Complete prerequisite blocker tasks to unlock dependent work.',
          'Quarantine blocked tasks from immediate execution.',
          'Re-evaluate dependent tasks once unblocked.',
        ],
        recommendedTaskIdsToKeep: blockers.map((b) => b.task.id),
        recommendedTaskIdsToDefer: simulation.blockedTaskIds,
      };
    }

    // 2. REDUCE_SCOPE Strategy
    if (hasBehindSchedule || hasCapacityExceeded || simulation.deferredTaskIds.length > 0) {
      const selected = orderedTasks.filter((o) => simulation.selectedTaskIds.includes(o.task.id));
      const deferred = orderedTasks.filter((o) => simulation.deferredTaskIds.includes(o.task.id));

      return {
        type: RecoveryStrategyType.REDUCE_SCOPE,
        title: 'Scope Reduction & Workload Rebalance',
        explanation: `Available capacity is insufficient for the full schedule. Retain top ${selected.length} high-impact task(s) and defer secondary items.`,
        steps: [
          `Focus exclusively on ${selected.length} core task(s) that fit within remaining time.`,
          `Intentionally defer ${deferred.length} secondary task(s) rather than rolling over stress.`,
          'Protect daily finish time by adhering strictly to capacity limits.',
        ],
        recommendedTaskIdsToKeep: selected.map((s) => s.task.id),
        recommendedTaskIdsToDefer: deferred.map((d) => d.task.id),
      };
    }

    // 3. FOCUS_CORE_WORK Strategy
    const highUrgent = orderedTasks.filter(
      (o) => o.task.priority === TaskPriority.HIGH || o.task.priority === TaskPriority.URGENT
    );
    if (highUrgent.length >= 3) {
      return {
        type: RecoveryStrategyType.FOCUS_CORE_WORK,
        title: 'High-Impact Focus Alignment',
        explanation: 'Multiple high-priority items are active. Sequence the top 2 urgent items before context-switching.',
        steps: [
          'Lock in single-task focus on the top priority task.',
          'Defer non-essential administrative tasks.',
        ],
        recommendedTaskIdsToKeep: highUrgent.slice(0, 2).map((o) => o.task.id),
        recommendedTaskIdsToDefer: [],
      };
    }

    // 4. MAINTAIN_PACE Default
    return {
      type: RecoveryStrategyType.MAINTAIN_PACE,
      title: 'Maintain Current Execution Rhythm',
      explanation: 'Your planned tasks align realistically with available time and dependencies.',
      steps: ['Continue executing planned tasks in recommended order.'],
      recommendedTaskIdsToKeep: simulation.selectedTaskIds,
      recommendedTaskIdsToDefer: [],
    };
  }
}
