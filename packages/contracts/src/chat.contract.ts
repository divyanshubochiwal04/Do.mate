import { z } from 'zod';

export const createConversationSchema = z.object({
  title: z.string().max(255).default('New Conversation'),
  contextTaskId: z.string().uuid().optional(),
  contextProjectId: z.string().uuid().optional(),
});

export type CreateConversationDto = z.infer<typeof createConversationSchema>;

export const sendChatMessageSchema = z.object({
  conversationId: z.string().uuid(),
  content: z.string().min(1, 'Message content cannot be empty').max(5000),
});

export type SendChatMessageDto = z.infer<typeof sendChatMessageSchema>;
