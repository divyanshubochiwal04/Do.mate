import { z } from 'zod';
import { TaskPriority, TaskStatus } from '@domate/types';

export const createTaskSchema = z.object({
  title: z.string().min(1, 'Task title is required').max(255),
  description: z.string().max(5000).optional(),
  priority: z.nativeEnum(TaskPriority).default(TaskPriority.MEDIUM),
  status: z.nativeEnum(TaskStatus).default(TaskStatus.TODO),
  assigneeId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
  tags: z.array(z.string()).default([]),
  labels: z.array(z.string()).default([]),
  startDate: z.coerce.date().optional(),
  dueDate: z.coerce.date().optional(),
  estimatedDurationMinutes: z.coerce.number().int().min(1).max(1440).optional(),
  parentTaskId: z.string().uuid().optional(),
});

export type CreateTaskDto = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = createTaskSchema.partial().extend({
  isBlocked: z.boolean().optional(),
  blockerReason: z.string().max(1000).optional().nullable(),
  actualDurationMinutes: z.coerce.number().int().min(0).optional(),
});

export type UpdateTaskDto = z.infer<typeof updateTaskSchema>;

export const queryTasksSchema = z.object({
  status: z.nativeEnum(TaskStatus).optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  assigneeId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
  isBlocked: z.coerce.boolean().optional(),
  search: z.string().optional(),
  dueDateFrom: z.coerce.date().optional(),
  dueDateTo: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type QueryTasksDto = z.infer<typeof queryTasksSchema>;

export const createSubtaskSchema = z.object({
  title: z.string().min(1, 'Subtask title is required').max(255),
  dueDate: z.coerce.date().optional(),
  order: z.coerce.number().int().default(0),
});

export type CreateSubtaskDto = z.infer<typeof createSubtaskSchema>;

export const updateSubtaskSchema = createSubtaskSchema.partial().extend({
  isCompleted: z.boolean().optional(),
});

export type UpdateSubtaskDto = z.infer<typeof updateSubtaskSchema>;
