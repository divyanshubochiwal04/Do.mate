import { z } from 'zod';
import {
  DayPlanHealthStatus,
  IntelligenceSignalType,
  RecommendationType,
  SignalSeverity,
} from '@domate/types';

export const signalEvidenceSchema = z.object({
  taskIds: z.array(z.string().uuid()).optional(),
  dates: z.array(z.string()).optional(),
  metrics: z.record(z.union([z.number(), z.string()])).optional(),
});

export const intelligenceSignalSchema = z.object({
  type: z.nativeEnum(IntelligenceSignalType),
  severity: z.nativeEnum(SignalSeverity),
  confidence: z.number().min(0).max(1),
  evidence: signalEvidenceSchema,
  explanation: z.string(),
});

export const dayPlanHealthSchema = z.object({
  status: z.nativeEnum(DayPlanHealthStatus),
  score: z.number().min(0).max(100),
  reasons: z.array(z.string()),
  metrics: z.object({
    totalPlannedMinutes: z.number(),
    completedMinutes: z.number(),
    remainingMinutes: z.number(),
    completionPercentage: z.number(),
    activeTaskCount: z.number(),
    highUrgentTaskCount: z.number(),
    blockedTaskCount: z.number(),
    overdueTaskCount: z.number(),
    replanCount: z.number(),
  }),
});

export const recommendationSchema = z.object({
  id: z.string(),
  type: z.nativeEnum(RecommendationType),
  severity: z.nativeEnum(SignalSeverity),
  title: z.string(),
  message: z.string(),
  rationale: z.string(),
  relatedTaskIds: z.array(z.string().uuid()).optional(),
  suggestedAction: z
    .object({
      type: z.string(),
      payload: z.record(z.unknown()),
    })
    .optional(),
});

export const dailyIntelligenceSchema = z.object({
  date: z.string(),
  dayPlanHealth: dayPlanHealthSchema,
  signals: z.array(intelligenceSignalSchema),
  recommendations: z.array(recommendationSchema),
  summary: z.string(),
});

export const queryDailyIntelligenceSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export type QueryDailyIntelligenceDto = z.infer<typeof queryDailyIntelligenceSchema>;

export const queryWeeklyIntelligenceSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export type QueryWeeklyIntelligenceDto = z.infer<typeof queryWeeklyIntelligenceSchema>;
