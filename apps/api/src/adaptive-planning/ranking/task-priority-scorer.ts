import { Injectable } from '@nestjs/common';
import {
  PriorityFactorType,
  ScoreFactor,
  TaskPriority,
  TaskPriorityScore,
} from '@domate/types';
import { TaskScoringContext } from './ranking.types';

@Injectable()
export class TaskPriorityScorer {
  score(ctx: TaskScoringContext): TaskPriorityScore {
    const factors: ScoreFactor[] = [];
    const { task } = ctx;

    // 1. Priority Weight
    switch (task.priority) {
      case TaskPriority.URGENT:
        factors.push({
          factor: PriorityFactorType.URGENT_PRIORITY,
          contribution: 35,
          explanation: 'Urgent priority baseline weight',
        });
        break;
      case TaskPriority.HIGH:
        factors.push({
          factor: PriorityFactorType.HIGH_PRIORITY,
          contribution: 25,
          explanation: 'High priority baseline weight',
        });
        break;
      case TaskPriority.MEDIUM:
        factors.push({
          factor: PriorityFactorType.MEDIUM_PRIORITY,
          contribution: 15,
          explanation: 'Medium priority baseline weight',
        });
        break;
      case TaskPriority.LOW:
      default:
        factors.push({
          factor: PriorityFactorType.LOW_PRIORITY,
          contribution: 5,
          explanation: 'Low priority baseline weight',
        });
        break;
    }

    // 2. Deadline Proximity
    if (ctx.isOverdue) {
      factors.push({
        factor: PriorityFactorType.OVERDUE,
        contribution: 30,
        explanation: 'Past due deadline requires immediate recovery',
      });
    } else if (ctx.isDueToday) {
      factors.push({
        factor: PriorityFactorType.DUE_TODAY,
        contribution: 20,
        explanation: 'Due today deadline proximity',
      });
    } else if (ctx.isDueTomorrow) {
      factors.push({
        factor: PriorityFactorType.DUE_TOMORROW,
        contribution: 10,
        explanation: 'Due tomorrow advance preparation',
      });
    }

    // 3. Dependency Impact
    if (ctx.blocksOtherTasksCount > 0) {
      const bonus = Math.min(30, ctx.blocksOtherTasksCount * 15);
      factors.push({
        factor: PriorityFactorType.BLOCKS_OTHERS,
        contribution: bonus,
        explanation: `Unblocks ${ctx.blocksOtherTasksCount} dependent downstream task(s)`,
      });
    }

    if (ctx.unblocksCriticalCount > 0) {
      factors.push({
        factor: PriorityFactorType.UNBLOCKS_CRITICAL_CHAIN,
        contribution: 15,
        explanation: 'Unblocks a high-priority downstream execution chain',
      });
    }

    // 4. Carryover & Schedule context
    if (ctx.isCarryover) {
      factors.push({
        factor: PriorityFactorType.CARRYOVER,
        contribution: 10,
        explanation: 'Unfinished carryover from previous day plan',
      });
    }

    if (ctx.isCurrentlyScheduled) {
      factors.push({
        factor: PriorityFactorType.CURRENTLY_SCHEDULED,
        contribution: 10,
        explanation: 'Already committed in today’s focus plan',
      });
    }

    // 5. Effort Fit Bonus (quick win: <= 45m that fits capacity)
    const est = task.estimatedDurationMinutes || 30;
    if (est <= 45 && est <= ctx.remainingCapacityMinutes) {
      factors.push({
        factor: PriorityFactorType.EFFORT_FIT_BONUS,
        contribution: 10,
        explanation: `Quick focused task (${est}m) perfectly fits remaining window`,
      });
    }

    const totalScore = factors.reduce((sum, f) => sum + f.contribution, 0);

    return {
      taskId: task.id,
      totalScore,
      factors,
    };
  }
}
