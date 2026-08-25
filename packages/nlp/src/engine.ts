import { NlpParseResult, CoreIntent } from '@domate/types';
import { normalizeRomanHindi } from './normalizer.js';
import { detectIntent } from './intent-detector.js';
import { extractEntities } from './entity-extractor.js';
import { resolveContext, ConversationContextState } from './context-resolver.js';

export class NlpEngine {
  public parse(message: string, context?: ConversationContextState): NlpParseResult {
    const rawMessage = message.trim();
    const normalizedText = normalizeRomanHindi(rawMessage);

    // 1. Detect Intent
    const { intent, confidence } = detectIntent(normalizedText);

    // 2. Extract Entities
    const extractedEntities = extractEntities(rawMessage, normalizedText);

    // 3. Check for Multi-Action Clauses (e.g. "Task complete kar do aur kal ka plan replan kar do")
    let subActions: NlpParseResult['subActions'];
    const compoundParts = rawMessage.split(/\baur\b|\band\b|\bphir\b|\bthen\b/i).map((s) => s.trim()).filter(Boolean);

    if (compoundParts.length > 1) {
      const detectedSubActions = compoundParts
        .map((part) => {
          const normPart = normalizeRomanHindi(part);
          const subDetection = detectIntent(normPart);
          const subEntities = extractEntities(part, normPart);
          return {
            intent: subDetection.intent,
            confidence: subDetection.confidence,
            entities: subEntities,
            rawClause: part,
          };
        })
        .filter((sa) => sa.intent !== CoreIntent.UNKNOWN && sa.confidence >= 0.7);

      // If we found 2 or more distinct actionable intents
      if (detectedSubActions.length >= 2) {
        subActions = detectedSubActions;
      }
    }

    // 4. Resolve Multi-Turn Context
    const { resolvedIntent, resolvedEntities, isClarificationAnswer } = resolveContext(
      extractedEntities,
      intent,
      context
    );

    const finalConfidence = isClarificationAnswer ? Math.max(0.85, confidence) : confidence;
    const isAmbiguous = finalConfidence < 0.6 && resolvedIntent === CoreIntent.UNKNOWN;

    // 5. Generate clarification if needed
    let clarificationPrompt: string | undefined;
    if (isAmbiguous) {
      clarificationPrompt =
        'I am not sure what you would like to do. You can say things like "Create task Website testing due tomorrow", "What is my plan for today?", or "Set alarm at 7:00 AM".';
    } else if (resolvedIntent === CoreIntent.CREATE_TASK && !resolvedEntities.taskTitle) {
      clarificationPrompt = 'What is the title of the task you would like to create?';
    }

    return {
      rawMessage,
      normalizedMessage: normalizedText,
      intent: resolvedIntent,
      confidence: finalConfidence,
      entities: resolvedEntities,
      isAmbiguous,
      clarificationPrompt,
      subActions,
    };
  }
}

export const defaultNlpEngine = new NlpEngine();
