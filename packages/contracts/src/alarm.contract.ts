import { z } from 'zod';

export const createAlarmSchema = z.object({
  title: z.string().min(1, 'Alarm title is required').max(255),
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Time must be in 24-hour format HH:mm e.g. 07:30'),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).default([]),
  soundName: z.string().optional(),
  vibrate: z.boolean().default(true),
  snoozeDurationMinutes: z.coerce.number().int().min(1).max(60).default(5),
  autoStopMinutes: z.coerce.number().int().min(1).max(60).default(10),
  taskId: z.string().uuid().optional(),
});

export type CreateAlarmDto = z.infer<typeof createAlarmSchema>;

export const updateAlarmSchema = createAlarmSchema.partial().extend({
  isEnabled: z.boolean().optional(),
});

export type UpdateAlarmDto = z.infer<typeof updateAlarmSchema>;
