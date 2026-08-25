import { Injectable } from '@nestjs/common';
import {
  IntelligenceSignal,
  Recommendation,
  SignalSeverity,
} from '@domate/types';
import { RECOMMENDATION_RULES } from './recommendation-rules';

const SEVERITY_WEIGHT: Record<SignalSeverity, number> = {
  [SignalSeverity.HIGH]: 4,
  [SignalSeverity.MEDIUM]: 3,
  [SignalSeverity.LOW]: 2,
  [SignalSeverity.INFO]: 1,
};

@Injectable()
export class RecommendationEngineService {
  /**
   * Generate prioritized, deduplicated, explainable recommendations from signals.
   * Caps results at maxRecommendations (default 3).
   */
  generateRecommendations(
    signals: IntelligenceSignal[],
    maxRecommendations = 3
  ): Recommendation[] {
    if (!signals || signals.length === 0) {
      return [];
    }

    const generated: Recommendation[] = [];
    const seenTypes = new Set<string>();

    for (const rule of RECOMMENDATION_RULES) {
      const matchingSignals = signals.filter((s) =>
        rule.triggerSignalTypes.includes(s.type)
      );

      if (matchingSignals.length > 0) {
        const rec = rule.generate(matchingSignals);
        if (rec && !seenTypes.has(rec.type)) {
          seenTypes.add(rec.type);
          generated.push(rec);
        }
      }
    }

    // Sort by severity (HIGH > MEDIUM > LOW > INFO)
    generated.sort(
      (a, b) => (SEVERITY_WEIGHT[b.severity] || 0) - (SEVERITY_WEIGHT[a.severity] || 0)
    );

    // Limit to max recommendations
    return generated.slice(0, maxRecommendations);
  }
}
