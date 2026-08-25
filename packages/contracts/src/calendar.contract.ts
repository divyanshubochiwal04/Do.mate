import { z } from 'zod';
import { CalendarEventType } from '@domate/types';

export const createCalendarEventSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255),
  description: z.string().max(1000).optional(),
  type: z.nativeEnum(CalendarEventType).default(CalendarEventType.EVENT),
  start: z.coerce.date(),
  end: z.coerce.date().optional(),
  allDay: z.boolean().default(false),
  color: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type CreateCalendarEventDto = z.infer<typeof createCalendarEventSchema>;

export const queryCalendarSchema = z.object({
  start: z.coerce.date(),
  end: z.coerce.date(),
  types: z.array(z.nativeEnum(CalendarEventType)).optional(),
});

export type QueryCalendarDto = z.infer<typeof queryCalendarSchema>;
