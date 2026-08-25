import { Injectable } from '@nestjs/common';
import {
  AdaptivePlanDiff,
  PlanChangeItem,
  PlanChangeType,
  ScoredOrderedTask,
  Task,
} from '@domate/types';

export interface PlanDiffInput {
  currentPlannedTasks: Task[];
  selectedOrderedTasks: ScoredOrderedTask[];
  deferredTasks: ScoredOrderedTask[];
  blockedTasks: ScoredOrderedTask[];
}

@Injectable()
export class AdaptivePlanDiffService {
  computeDiff(input: PlanDiffInput): { diff: AdaptivePlanDiff; changes: PlanChangeItem[] } {
    const { currentPlannedTasks, selectedOrderedTasks, deferredTasks: _deferredTasks, blockedTasks } = input;

    const currentMap = new Map<string, { task: Task; order: number }>();
    currentPlannedTasks.forEach((t, i) => currentMap.set(t.id, { task: t, order: i + 1 }));

    const proposedIds = selectedOrderedTasks.map((s) => s.task.id);
    const proposedSet = new Set(proposedIds);

    const keptTaskIds: string[] = [];
    const movedOutTaskIds: string[] = [];
    const newlyAddedTaskIds: string[] = [];
    const reorderedTaskIds: string[] = [];
    const blockedTaskIds: string[] = blockedTasks.map((b) => b.task.id);

    const changes: PlanChangeItem[] = [];

    // 1. Evaluate selected tasks
    selectedOrderedTasks.forEach((item, index) => {
      const taskId = item.task.id;
      const newOrder = index + 1;
      const currentEntry = currentMap.get(taskId);

      if (currentEntry) {
        keptTaskIds.push(taskId);
        if (currentEntry.order !== newOrder) {
          reorderedTaskIds.push(taskId);
          changes.push({
            taskId,
            taskTitle: item.task.title,
            type: PlanChangeType.REORDER,
            previousOrder: currentEntry.order,
            newOrder,
            reason: `Reordered to #${newOrder} to prioritize dependency unlocking and high-impact work.`,
          });
        } else {
          changes.push({
            taskId,
            taskTitle: item.task.title,
            type: PlanChangeType.KEEP_TODAY,
            previousOrder: currentEntry.order,
            newOrder,
            reason: 'Maintained in today’s plan within available capacity.',
          });
        }
      } else {
        newlyAddedTaskIds.push(taskId);
        changes.push({
          taskId,
          taskTitle: item.task.title,
          type: PlanChangeType.ADD_TO_TODAY,
          newOrder,
          reason: 'Added to today’s plan due to high priority and capacity availability.',
        });
      }
    });

    // 2. Evaluate tasks moved out of today
    for (const [taskId, entry] of currentMap.entries()) {
      if (!proposedSet.has(taskId)) {
        movedOutTaskIds.push(taskId);
        const isBlocked = blockedTasks.some((b) => b.task.id === taskId);
        changes.push({
          taskId,
          taskTitle: entry.task.title,
          type: isBlocked ? PlanChangeType.FLAG_BLOCKED : PlanChangeType.MOVE_OUT_OF_TODAY,
          previousOrder: entry.order,
          reason: isBlocked
            ? 'Removed from today’s active queue due to dependency blockers.'
            : 'Deferred to protect daily focus capacity.',
        });
      }
    }

    const previousTotalMinutes = currentPlannedTasks.reduce(
      (sum, t) => sum + (t.estimatedDurationMinutes || 30),
      0
    );
    const proposedTotalMinutes = selectedOrderedTasks.reduce(
      (sum, t) => sum + (t.estimatedMinutes || 30),
      0
    );
    const netMinutesSaved = Math.max(0, previousTotalMinutes - proposedTotalMinutes);

    return {
      diff: {
        keptTaskIds,
        movedOutTaskIds,
        newlyAddedTaskIds,
        reorderedTaskIds,
        blockedTaskIds,
        previousTotalMinutes,
        proposedTotalMinutes,
        netMinutesSaved,
      },
      changes,
    };
  }
}
