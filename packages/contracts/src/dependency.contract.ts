import { z } from 'zod';
import { DependencyType } from '@domate/types';

export const createDependencySchema = z.object({
  sourceTaskId: z.string().uuid(),
  targetTaskId: z.string().uuid(),
  type: z.nativeEnum(DependencyType).default(DependencyType.BLOCKS),
});

export type CreateDependencyDto = z.infer<typeof createDependencySchema>;

export const markTaskBlockedSchema = z.object({
  blockerReason: z.string().min(1, 'Blocker reason is required').max(1000),
  blockingTaskId: z.string().uuid().optional(),
});

export type MarkTaskBlockedDto = z.infer<typeof markTaskBlockedSchema>;
