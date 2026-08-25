import { z } from 'zod';
import { ProposalTriggerType } from '@domate/types';

export const queryAdaptivePlanningSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export type QueryAdaptivePlanningDto = z.infer<typeof queryAdaptivePlanningSchema>;

export const createAdaptivePlanProposalSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  trigger: z.nativeEnum(ProposalTriggerType).optional(),
  reason: z.string().optional(),
});

export type CreateAdaptivePlanProposalDto = z.infer<typeof createAdaptivePlanProposalSchema>;

export const applyAdaptivePlanProposalSchema = z.object({
  proposalId: z.string().min(1),
});

export type ApplyAdaptivePlanProposalDto = z.infer<typeof applyAdaptivePlanProposalSchema>;
