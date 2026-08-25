import { z } from 'zod';
import { ReviewStatus } from '@domate/types';

export const requestReviewSchema = z.object({
  taskId: z.string().uuid(),
  reviewerId: z.string().uuid().optional(),
  checklist: z
    .array(
      z.object({
        item: z.string().min(1),
        checked: z.boolean().default(false),
      })
    )
    .default([]),
});

export type RequestReviewDto = z.infer<typeof requestReviewSchema>;

export const submitReviewVerdictSchema = z.object({
  status: z.enum([ReviewStatus.APPROVED, ReviewStatus.REJECTED, ReviewStatus.CHANGES_REQUESTED]),
  feedback: z.string().max(2000).optional(),
});

export type SubmitReviewVerdictDto = z.infer<typeof submitReviewVerdictSchema>;
