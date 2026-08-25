import { Injectable } from '@nestjs/common';
import { ExecutionContext, Task, TaskStatus } from '@domate/types';

export interface ExecutionContextInput {
  date: string;
  tasks: Task[];
  plannedTasks: Task[];
  overdueTasks: Task[];
  replanCount?: number;
  currentTimeStr?: string; // HH:mm format (optional override for testing)
  windowStart?: string; // default "08:00"
  windowEnd?: string; // default "22:00"
  bufferRatio?: number; // default 0.75
}

@Injectable()
export class ExecutionContextAnalyzer {
  analyze(input: ExecutionContextInput): ExecutionContext {
    const {
      date,
      tasks,
      plannedTasks,
      overdueTasks,
      replanCount = 0,
      currentTimeStr,
      windowStart = '08:00',
      windowEnd = '22:00',
      bufferRatio = 0.75,
    } = input;

    // 1. Current time determination
    const now = new Date();
    const currentHH = String(now.getHours()).padStart(2, '0');
    const currentMM = String(now.getMinutes()).padStart(2, '0');
    const currentTime = currentTimeStr || `${currentHH}:${currentMM}`;

    // 2. Compute remaining minutes in productive window
    const [startH, startM] = windowStart.split(':').map(Number);
    const [endH, endM] = windowEnd.split(':').map(Number);
    const [curH, curM] = currentTime.split(':').map(Number);

    const windowEndMinutes = (endH || 22) * 60 + (endM || 0);
    const currentMinutes = (curH || 0) * 60 + (curM || 0);
    const windowStartMinutes = (startH || 8) * 60 + (startM || 0);

    let remainingDayMinutes = 0;
    if (currentMinutes < windowStartMinutes) {
      remainingDayMinutes = windowEndMinutes - windowStartMinutes;
    } else if (currentMinutes < windowEndMinutes) {
      remainingDayMinutes = windowEndMinutes - currentMinutes;
    } else {
      remainingDayMinutes = 0; // Past productive window
    }

    const availablePlanningCapacityMinutes = Math.round(remainingDayMinutes * bufferRatio);

    // 3. Categorize task collections
    const completedTaskIds = tasks.filter((t) => t.status === TaskStatus.COMPLETED).map((t) => t.id);
    const activeTasks = tasks.filter((t) => t.status !== TaskStatus.COMPLETED);
    const activeTaskIds = activeTasks.map((t) => t.id);
    const blockedTaskIds = activeTasks.filter((t) => t.isBlocked).map((t) => t.id);
    const pendingTaskIds = activeTasks.filter((t) => !t.isBlocked).map((t) => t.id);
    const overdueTaskIds = overdueTasks.filter((t) => t.status !== TaskStatus.COMPLETED).map((t) => t.id);

    const totalPlannedMinutes = plannedTasks.reduce(
      (acc, t) => acc + (t.estimatedDurationMinutes || 30),
      0
    );

    const completedPlannedTasks = plannedTasks.filter((t) => t.status === TaskStatus.COMPLETED);
    const completedMinutes = completedPlannedTasks.reduce(
      (acc, t) => acc + (t.actualDurationMinutes || t.estimatedDurationMinutes || 30),
      0
    );

    const remainingEstimatedMinutes = plannedTasks
      .filter((t) => t.status !== TaskStatus.COMPLETED)
      .reduce((acc, t) => acc + (t.estimatedDurationMinutes || 30), 0);

    return {
      date,
      currentTime,
      productiveWindowStart: windowStart,
      productiveWindowEnd: windowEnd,
      remainingDayMinutes,
      availablePlanningCapacityMinutes,
      executionBufferRatio: bufferRatio,
      totalPlannedMinutes,
      completedMinutes,
      remainingEstimatedMinutes,
      completedTaskIds,
      activeTaskIds,
      pendingTaskIds,
      blockedTaskIds,
      overdueTaskIds,
      replanCount,
    };
  }
}
