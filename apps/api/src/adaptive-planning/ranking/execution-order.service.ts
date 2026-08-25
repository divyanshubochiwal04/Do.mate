import { Injectable } from '@nestjs/common';
import { ScoredOrderedTask, Task, TaskPriorityScore } from '@domate/types';
import { TaskDependencyInfo } from './ranking.types';

export interface ExecutionOrderInput {
  tasks: Task[];
  scores: Map<string, TaskPriorityScore>;
  dependencies: TaskDependencyInfo[];
}

@Injectable()
export class ExecutionOrderService {
  /**
   * Sorts tasks deterministically:
   * 1. Prerequisites / Blockers always precede dependent tasks (topological constraint).
   * 2. Among ready tasks, highest priority score goes first.
   */
  computeOrder(input: ExecutionOrderInput): ScoredOrderedTask[] {
    const { tasks, scores, dependencies } = input;
    if (tasks.length === 0) return [];

    const taskMap = new Map<string, Task>(tasks.map((t) => [t.id, t]));
    const depMap = new Map<string, TaskDependencyInfo>(
      dependencies.map((d) => [d.taskId, d])
    );

    // In-degree tracking (how many unfinished tasks block this task)
    const inDegree = new Map<string, number>();
    const outgoing = new Map<string, string[]>(); // blocker -> [blocked]

    for (const t of tasks) {
      const depInfo = depMap.get(t.id);
      const blockersInSet = (depInfo?.blockedByTaskIds || []).filter((id) => taskMap.has(id));
      inDegree.set(t.id, blockersInSet.length);

      for (const blockerId of blockersInSet) {
        const existing = outgoing.get(blockerId) || [];
        existing.push(t.id);
        outgoing.set(blockerId, existing);
      }
    }

    const ordered: ScoredOrderedTask[] = [];
    const readySet = new Set<string>();

    for (const [id, deg] of inDegree.entries()) {
      if (deg === 0) readySet.add(id);
    }

    let currentOrder = 1;

    while (readySet.size > 0) {
      // Pick highest score among ready tasks
      let bestTaskId: string | null = null;
      let bestScore = -1;

      for (const id of readySet) {
        const score = scores.get(id)?.totalScore || 0;
        if (score > bestScore) {
          bestScore = score;
          bestTaskId = id;
        }
      }

      if (!bestTaskId) {
        // Fallback to first
        bestTaskId = readySet.values().next().value || null;
      }

      readySet.delete(bestTaskId!);
      const task = taskMap.get(bestTaskId!)!;
      const depInfo = depMap.get(bestTaskId!);
      const unblocksTaskIds = (depInfo?.blocksTaskIds || []).filter((id) => taskMap.has(id));

      ordered.push({
        task,
        score: scores.get(bestTaskId!) || { taskId: bestTaskId!, totalScore: 0, factors: [] },
        executionOrder: currentOrder++,
        isBlocker: unblocksTaskIds.length > 0,
        unblocksTaskIds,
        estimatedMinutes: task.estimatedDurationMinutes || 30,
      });

      // Reduce in-degree of downstream tasks
      const dependents = outgoing.get(bestTaskId!) || [];
      for (const depId of dependents) {
        const curDeg = inDegree.get(depId) || 1;
        const newDeg = curDeg - 1;
        inDegree.set(depId, newDeg);
        if (newDeg === 0) {
          readySet.add(depId);
        }
      }
    }

    // If there were circular tasks or unreachable nodes, append remaining by score
    if (ordered.length < tasks.length) {
      const addedIds = new Set(ordered.map((o) => o.task.id));
      const remaining = tasks.filter((t) => !addedIds.has(t.id));
      remaining.sort(
        (a, b) => (scores.get(b.id)?.totalScore || 0) - (scores.get(a.id)?.totalScore || 0)
      );

      for (const task of remaining) {
        const depInfo = depMap.get(task.id);
        const unblocksTaskIds = (depInfo?.blocksTaskIds || []).filter((id) => taskMap.has(id));
        ordered.push({
          task,
          score: scores.get(task.id) || { taskId: task.id, totalScore: 0, factors: [] },
          executionOrder: currentOrder++,
          isBlocker: unblocksTaskIds.length > 0,
          unblocksTaskIds,
          estimatedMinutes: task.estimatedDurationMinutes || 30,
        });
      }
    }

    return ordered;
  }
}
