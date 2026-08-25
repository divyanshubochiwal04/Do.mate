import { Injectable } from '@nestjs/common';
import { PlanSimulationResult } from '@domate/types';
import { SimulationInput } from './simulation.types';

@Injectable()
export class PlanSimulatorService {
  simulate(input: SimulationInput): PlanSimulationResult {
    const { orderedTasks, availableCapacityMinutes } = input;

    const selectedTaskIds: string[] = [];
    const deferredTaskIds: string[] = [];
    const blockedTaskIds: string[] = [];
    const rationale: string[] = [];

    let accumulatedMinutes = 0;
    let totalWorkMinutes = 0;

    for (const item of orderedTasks) {
      const task = item.task;
      const duration = item.estimatedMinutes || 30;
      totalWorkMinutes += duration;

      if (task.isBlocked) {
        blockedTaskIds.push(task.id);
        rationale.push(`Task "${task.title}" is blocked by dependencies and cannot be scheduled for immediate execution.`);
        continue;
      }

      // Check if task fits into remaining available capacity
      if (accumulatedMinutes + duration <= availableCapacityMinutes) {
        selectedTaskIds.push(task.id);
        accumulatedMinutes += duration;
      } else {
        deferredTaskIds.push(task.id);
        rationale.push(
          `Task "${task.title}" (${duration}m) deferred because accumulated workload (${accumulatedMinutes + duration}m) exceeds available capacity (${availableCapacityMinutes}m).`
        );
      }
    }

    const overloadMinutes = Math.max(0, totalWorkMinutes - availableCapacityMinutes);
    const utilizationPercentage =
      availableCapacityMinutes > 0
        ? Math.min(100, Math.round((accumulatedMinutes / availableCapacityMinutes) * 100))
        : 0;

    const confidence = deferredTaskIds.length === 0 ? 0.95 : Math.max(0.6, 1 - deferredTaskIds.length * 0.1);

    if (deferredTaskIds.length === 0 && blockedTaskIds.length === 0) {
      rationale.push(`All ${selectedTaskIds.length} candidate tasks fit comfortably within available capacity (${accumulatedMinutes}/${availableCapacityMinutes} mins).`);
    }

    return {
      capacityMinutes: availableCapacityMinutes,
      totalWorkMinutes,
      selectedTaskIds,
      deferredTaskIds,
      blockedTaskIds,
      overloadMinutes,
      utilizationPercentage,
      confidence,
      rationale,
    };
  }
}
