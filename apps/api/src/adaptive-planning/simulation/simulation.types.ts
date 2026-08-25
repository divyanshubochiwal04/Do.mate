import { ScoredOrderedTask } from '@domate/types';

export interface SimulationInput {
  orderedTasks: ScoredOrderedTask[];
  availableCapacityMinutes: number;
}
