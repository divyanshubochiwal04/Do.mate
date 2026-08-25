import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Task, TaskStatus } from '@domate/types';

export interface TaskResolutionResult {
  match?: Task | null;
  candidates: Task[];
  status: 'EXACT_MATCH' | 'SINGLE_ACTIVE_MATCH' | 'AMBIGUOUS' | 'NOT_FOUND';
}

const GENERIC_TASK_KEYWORDS = new Set([
  'task',
  'kaam',
  'is task',
  'this task',
  'mera task',
  'meri task',
  'wo task',
  'woh task',
  'last task',
  'previous task',
  'pehle wala task',
  'yeh task',
  'aaj ka task',
  'kal ka task',
  'pending task',
  'completed task',
  'all tasks',
  'saare task',
  'my task',
]);

@Injectable()
export class TaskCommandResolverService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Safely resolve which user task is referenced by an NLP command
   */
  async resolveTask(
    userId: string,
    params: {
      taskTitle?: string;
      dueDate?: Date | null;
      contextTaskId?: string | null;
    }
  ): Promise<TaskResolutionResult> {
    const { taskTitle, dueDate, contextTaskId } = params;

    // 1. If explicit context task ID is provided
    if (contextTaskId) {
      const task = await this.prisma.task.findFirst({
        where: { id: contextTaskId, userId },
      });
      if (task) {
        return { match: task as unknown as Task, candidates: [task as unknown as Task], status: 'EXACT_MATCH' };
      }
    }

    // 2. If a clean task title was extracted and it is not a generic reference
    const cleanedTitle = taskTitle?.trim();
    const isGenericKeyword =
      !cleanedTitle ||
      GENERIC_TASK_KEYWORDS.has(cleanedTitle.toLowerCase()) ||
      /^(is|mera|meri|wo|woh|this|that|last|previous|aaj ka|kal ka|pending)?\s*(task|kaam)$/i.test(cleanedTitle);

    if (cleanedTitle && !isGenericKeyword) {
      // Find tasks matching title (case-insensitive substring or exact)
      const matchingTasks = await this.prisma.task.findMany({
        where: {
          userId,
          title: {
            contains: cleanedTitle,
            mode: 'insensitive',
          },
        },
        orderBy: { updatedAt: 'desc' },
        take: 10,
      });

      if (matchingTasks.length === 1 && matchingTasks[0]) {
        return { match: matchingTasks[0] as unknown as Task, candidates: matchingTasks as unknown as Task[], status: 'EXACT_MATCH' };
      }

      if (matchingTasks.length > 1) {
        const exactMatches = matchingTasks.filter(
          (t) => t.title.toLowerCase() === cleanedTitle.toLowerCase()
        );

        // If exactly 1 exact match exists
        if (exactMatches.length === 1 && exactMatches[0]) {
          return { match: exactMatches[0] as unknown as Task, candidates: matchingTasks as unknown as Task[], status: 'EXACT_MATCH' };
        }

        // If multiple duplicate tasks have the exact same title, check if only 1 is active
        const activeExact = exactMatches.filter((t) => t.status !== TaskStatus.COMPLETED);
        if (activeExact.length === 1 && activeExact[0]) {
          return { match: activeExact[0] as unknown as Task, candidates: matchingTasks as unknown as Task[], status: 'SINGLE_ACTIVE_MATCH' };
        }

        // If multiple active matches exist
        const activeMatches = matchingTasks.filter((t) => t.status !== TaskStatus.COMPLETED);
        if (activeMatches.length === 1 && activeMatches[0]) {
          return { match: activeMatches[0] as unknown as Task, candidates: matchingTasks as unknown as Task[], status: 'SINGLE_ACTIVE_MATCH' };
        }

        return { candidates: matchingTasks as unknown as Task[], status: 'AMBIGUOUS' };
      }

      // Keyword token fallback: if exact phrase wasn't found, search by significant tokens
      const tokens = cleanedTitle
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => !['wala', 'wali', 'wale', 'ko', 'ka', 'ki', 'ke', 'task', 'kaam', 'pehle', 'last', 'yeh', 'wo', 'this', 'that'].includes(w) && w.length >= 3);

      if (tokens.length > 0) {
        const tokenMatches = await this.prisma.task.findMany({
          where: {
            userId,
            AND: tokens.map((token) => ({
              title: { contains: token, mode: 'insensitive' },
            })),
          },
          orderBy: { updatedAt: 'desc' },
          take: 10,
        });

        if (tokenMatches.length === 1 && tokenMatches[0]) {
          return { match: tokenMatches[0] as unknown as Task, candidates: tokenMatches as unknown as Task[], status: 'EXACT_MATCH' };
        }

        if (tokenMatches.length > 1) {
          const activeTokenMatches = tokenMatches.filter((t) => t.status !== TaskStatus.COMPLETED);
          if (activeTokenMatches.length === 1 && activeTokenMatches[0]) {
            return { match: activeTokenMatches[0] as unknown as Task, candidates: tokenMatches as unknown as Task[], status: 'SINGLE_ACTIVE_MATCH' };
          }
          return { candidates: tokenMatches as unknown as Task[], status: 'AMBIGUOUS' };
        }
      }
    }

    // 3. If date context was mentioned (e.g. "kal ka task", "aaj ka task")
    if (dueDate) {
      const startOfDay = new Date(dueDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(dueDate);
      endOfDay.setHours(23, 59, 59, 999);

      const dateTasks = await this.prisma.task.findMany({
        where: {
          userId,
          dueDate: { gte: startOfDay, lte: endOfDay },
        },
        orderBy: { updatedAt: 'desc' },
        take: 5,
      });

      if (dateTasks.length === 1 && dateTasks[0]) {
        return { match: dateTasks[0] as unknown as Task, candidates: dateTasks as unknown as Task[], status: 'SINGLE_ACTIVE_MATCH' };
      }
      if (dateTasks.length > 1) {
        return { candidates: dateTasks as unknown as Task[], status: 'AMBIGUOUS' };
      }
    }

    // 4. Fallback: Lookup user's most recent active (TODO / IN_PROGRESS) tasks
    const recentActiveTasks = await this.prisma.task.findMany({
      where: {
        userId,
        status: { in: [TaskStatus.TODO, TaskStatus.IN_PROGRESS] },
      },
      orderBy: { updatedAt: 'desc' },
      take: 5,
    });

    if (recentActiveTasks.length === 1 && recentActiveTasks[0]) {
      return { match: recentActiveTasks[0] as unknown as Task, candidates: recentActiveTasks as unknown as Task[], status: 'SINGLE_ACTIVE_MATCH' };
    }

    if (recentActiveTasks.length > 1) {
      return { candidates: recentActiveTasks as unknown as Task[], status: 'AMBIGUOUS' };
    }

    return { candidates: [], status: 'NOT_FOUND' };
  }
}
