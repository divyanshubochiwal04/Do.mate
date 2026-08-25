import { ExtractedEntities, CoreIntent } from '@domate/types';

export interface ConversationContextState {
  conversationId: string;
  pendingIntent?: CoreIntent | null;
  pendingField?: 'assignee' | 'dueDate' | 'priority' | 'title' | null;
  lastTaskId?: string | null;
  lastTaskTitle?: string | null;
  lastAssigneeId?: string | null;
}

export function resolveContext(
  entities: ExtractedEntities,
  detectedIntent: CoreIntent,
  context?: ConversationContextState
): {
  resolvedIntent: CoreIntent;
  resolvedEntities: ExtractedEntities;
  isClarificationAnswer: boolean;
} {
  if (!context || !context.pendingField) {
    return {
      resolvedIntent: detectedIntent,
      resolvedEntities: entities,
      isClarificationAnswer: false,
    };
  }

  // If we were waiting for an answer to a previous prompt
  const updatedEntities = { ...entities };

  if (context.pendingField === 'assignee' && (entities.assigneeName || entities.taskTitle)) {
    updatedEntities.assigneeName = entities.assigneeName || entities.taskTitle;
    return {
      resolvedIntent: context.pendingIntent || CoreIntent.ASSIGN_TASK,
      resolvedEntities: updatedEntities,
      isClarificationAnswer: true,
    };
  }

  if (context.pendingField === 'dueDate' && entities.dueDate) {
    return {
      resolvedIntent: context.pendingIntent || CoreIntent.SET_DEADLINE,
      resolvedEntities: updatedEntities,
      isClarificationAnswer: true,
    };
  }

  return {
    resolvedIntent: detectedIntent,
    resolvedEntities: entities,
    isClarificationAnswer: false,
  };
}
