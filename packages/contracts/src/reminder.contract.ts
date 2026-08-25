import { z } from 'zod';
import { ReminderPriority, RecurrenceFrequency } from '@domate/types';

export const createReminderSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255),
  description: z.string().max(1000).optional(),
  remindAt: z.coerce.date(),
  priority: z.nativeEnum(ReminderPriority).default(ReminderPriority.MEDIUM),
  taskId: z.string().uuid().optional(),
  eventId: z.string().uuid().optional(),
  recurrence: z.nativeEnum(RecurrenceFrequency).optional(),
  recurrenceRule: z.string().optional(),
});

export type CreateReminderDto = z.infer<typeof createReminderSchema>;

export const updateReminderSchema = createReminderSchema.partial();
export type UpdateReminderDto = z.infer<typeof updateReminderSchema>;

export const snoozeReminderSchema = z.object({
  minutes: z.coerce.number().int().min(1).max(1440).default(15),
});

export type SnoozeReminderDto = z.infer<typeof snoozeReminderSchema>;
