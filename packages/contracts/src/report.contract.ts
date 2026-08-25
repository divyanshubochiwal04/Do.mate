import { z } from 'zod';
import { ReportTimeframe } from '@domate/types';

export const generateReportQuerySchema = z.object({
  timeframe: z.nativeEnum(ReportTimeframe).default(ReportTimeframe.WEEKLY),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  projectId: z.string().uuid().optional(),
});

export type GenerateReportQueryDto = z.infer<typeof generateReportQuerySchema>;
