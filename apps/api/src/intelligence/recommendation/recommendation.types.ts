import { IntelligenceSignal, Recommendation } from '@domate/types';

export interface RecommendationRule {
  id: string;
  triggerSignalTypes: string[];
  generate: (signals: IntelligenceSignal[], context?: Record<string, unknown>) => Recommendation | null;
}
