import { z } from 'zod';
import { DayPlanItemStatus } from '@domate/types';

export const createDayPlanItemSchema = z.object({
  taskId: z.string().uuid(),
  order: z.coerce.number().int().min(0),
  startTime: z.coerce.date().optional(),
  endTime: z.coerce.date().optional(),
  estimatedMinutes: z.coerce.number().int().min(1).max(1440),
  status: z.nativeEnum(DayPlanItemStatus).default(DayPlanItemStatus.SCHEDULED),
  notes: z.string().optional(),
});

export type CreateDayPlanItemDto = z.infer<typeof createDayPlanItemSchema>;

export const addSingleDayPlanItemSchema = z.object({
  taskId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD').optional(),
  estimatedMinutes: z.coerce.number().int().min(1).max(1440).optional(),
});

export type AddSingleDayPlanItemDto = z.infer<typeof addSingleDayPlanItemSchema>;

export const createDayPlanSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD'),
  targetWorkingHours: z.coerce.number().min(1).max(24).default(8),
  items: z.array(createDayPlanItemSchema).default([]),
});

export type CreateDayPlanDto = z.infer<typeof createDayPlanSchema>;

export const updateDayPlanItemSchema = z.object({
  status: z.nativeEnum(DayPlanItemStatus).optional(),
  isCompleted: z.boolean().optional(),
  actualMinutes: z.coerce.number().int().min(0).optional(),
  order: z.coerce.number().int().min(0).optional(),
  startTime: z.coerce.date().optional(),
  endTime: z.coerce.date().optional(),
  notes: z.string().optional(),
});

export type UpdateDayPlanItemDto = z.infer<typeof updateDayPlanItemSchema>;

export const replanDaySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD')
    .optional()
    .default(() => new Date().toISOString().split('T')[0]!),
  reason: z.string().min(1, 'Reason for replanning is required'),
});

export type ReplanDayDto = z.infer<typeof replanDaySchema>;
