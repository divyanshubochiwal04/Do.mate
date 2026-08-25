import { Injectable } from '@nestjs/common';
import { createHash } from 'crypto';
import {
  AdaptivePlanProposal,
  ProposalTriggerType,
  ScoredOrderedTask,
} from '@domate/types';
import { AdaptivePlanDiffService } from './adaptive-plan-diff.service';
import { PlanBuilderInput } from './adaptive-plan.types';

@Injectable()
export class AdaptivePlanBuilderService {
  constructor(private readonly diffService: AdaptivePlanDiffService) {}

  buildProposal(input: PlanBuilderInput): AdaptivePlanProposal {
    const {
      date,
      context,
      currentPlannedTasks,
      allActiveTasks,
      orderedTasks,
      simulation,
      recoveryStrategy,
      trigger = ProposalTriggerType.MANUAL,
      triggerReason,
    } = input;

    const proposalId = `prop_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    // 1. Generate state fingerprint for staleness detection
    const stateFingerprint = this.generateFingerprint(allActiveTasks, currentPlannedTasks);

    // 2. Partition tasks
    const selectedOrderedTasks: ScoredOrderedTask[] = [];
    const deferredTasks: ScoredOrderedTask[] = [];
    const blockedTasks: ScoredOrderedTask[] = [];

    const selectedSet = new Set(simulation.selectedTaskIds);
    const deferredSet = new Set(simulation.deferredTaskIds);
    const blockedSet = new Set(simulation.blockedTaskIds);

    for (const item of orderedTasks) {
      if (selectedSet.has(item.task.id)) selectedOrderedTasks.push(item);
      else if (deferredSet.has(item.task.id)) deferredTasks.push(item);
      else if (blockedSet.has(item.task.id)) blockedTasks.push(item);
    }

    // 3. Compute diff & changes
    const { diff, changes } = this.diffService.computeDiff({
      currentPlannedTasks,
      selectedOrderedTasks,
      deferredTasks,
      blockedTasks,
    });

    // 4. Project health scores
    const previousScore = Math.max(30, 100 - Math.round(context.remainingEstimatedMinutes / 10));
    const projectedScore = Math.min(95, 100 - Math.round(diff.proposedTotalMinutes / 20));

    const rationale = [
      ...simulation.rationale,
      `Strategy applied: ${recoveryStrategy.title}.`,
      diff.netMinutesSaved > 0
        ? `Rebalances schedule by saving ${diff.netMinutesSaved} minutes of over-allocated work.`
        : 'Aligns execution sequence with critical dependency path.',
    ];

    return {
      proposalId,
      date,
      stateFingerprint,
      trigger: {
        type: trigger,
        reason: triggerReason || 'Plan adaptation triggered by system analyzer',
      },
      currentPlan: {
        taskIds: currentPlannedTasks.map((t) => t.id),
        remainingMinutes: context.remainingEstimatedMinutes,
      },
      proposedPlan: {
        orderedTaskIds: selectedOrderedTasks.map((s) => s.task.id),
        selectedTaskIds: simulation.selectedTaskIds,
        deferredTaskIds: simulation.deferredTaskIds,
        blockedTaskIds: simulation.blockedTaskIds,
        totalEstimatedMinutes: diff.proposedTotalMinutes,
      },
      changes,
      diff,
      recoveryStrategy,
      healthImpact: {
        previousScore,
        projectedScore,
      },
      rationale,
      requiresApproval: true,
      createdAt: new Date().toISOString(),
    };
  }

  generateFingerprint(activeTasks: any[], plannedTasks: any[]): string {
    const rawTokens = [
      ...activeTasks.map(
        (t) =>
          `${t.id}:${t.title}:${t.status}:${t.priority}:${t.isBlocked}:${t.dueDate || ''}:${
            t.updatedAt instanceof Date ? t.updatedAt.getTime() : t.updatedAt || ''
          }`
      ),
      ...plannedTasks.map((t) => `plan:${t.id}:${t.status}`),
    ].sort();

    return createHash('sha256').update(rawTokens.join('|')).digest('hex');
  }
}
