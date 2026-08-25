import {
  IntelligenceSignalType,
  Recommendation,
  RecommendationType,
  SignalSeverity,
} from '@domate/types';
import { RecommendationRule } from './recommendation.types';

export const RECOMMENDATION_RULES: RecommendationRule[] = [
  // 1. Overloaded Day -> Replan or Reduce Scope
  {
    id: 'rule-overloaded-day',
    triggerSignalTypes: [IntelligenceSignalType.OVERLOADED_DAY],
    generate: (signals): Recommendation | null => {
      const signal = signals.find((s) => s.type === IntelligenceSignalType.OVERLOADED_DAY);
      if (!signal) return null;

      const plannedMins = signal.evidence.metrics?.plannedMinutes || '600+';
      return {
        id: `rec-overload-${Date.now()}`,
        type: RecommendationType.REPLAN_DAY,
        severity: signal.severity,
        title: 'Rebalance Today’s Schedule',
        message: `Your scheduled workload is approximately ${plannedMins} mins, exceeding sustainable capacity.`,
        rationale: signal.explanation,
        relatedTaskIds: signal.evidence.taskIds,
        suggestedAction: {
          type: 'REPLAN_DAY',
          payload: { reason: 'Workload capacity overload' },
        },
      };
    },
  },

  // 2. Blocked Work Ratio -> Resolve Blocker
  {
    id: 'rule-blocked-work',
    triggerSignalTypes: [IntelligenceSignalType.BLOCKED_WORK_RATIO],
    generate: (signals): Recommendation | null => {
      const signal = signals.find((s) => s.type === IntelligenceSignalType.BLOCKED_WORK_RATIO);
      if (!signal) return null;

      return {
        id: `rec-blocked-${Date.now()}`,
        type: RecommendationType.RESOLVE_BLOCKER,
        severity: signal.severity,
        title: 'Clear Blocked Tasks',
        message: 'A significant portion of your active tasks are blocked by upstream dependencies.',
        rationale: signal.explanation,
        relatedTaskIds: signal.evidence.taskIds,
        suggestedAction: {
          type: 'VIEW_BLOCKED_TASKS',
          payload: { filter: 'isBlocked' },
        },
      };
    },
  },

  // 3. Priority Saturation -> Review Priorities
  {
    id: 'rule-priority-conflict',
    triggerSignalTypes: [IntelligenceSignalType.PRIORITY_CONFLICT],
    generate: (signals): Recommendation | null => {
      const signal = signals.find((s) => s.type === IntelligenceSignalType.PRIORITY_CONFLICT);
      if (!signal) return null;

      return {
        id: `rec-priority-${Date.now()}`,
        type: RecommendationType.REVIEW_PRIORITIES,
        severity: signal.severity,
        title: 'Calibrate High-Priority Focus',
        message: 'Too many tasks are competing at HIGH/URGENT priority today.',
        rationale: signal.explanation,
        relatedTaskIds: signal.evidence.taskIds,
        suggestedAction: {
          type: 'FOCUS_TOP_TASKS',
          payload: { maxFocusCount: 2 },
        },
      };
    },
  },

  // 4. Overdue Cluster -> Recovery Strategy
  {
    id: 'rule-overdue-cluster',
    triggerSignalTypes: [IntelligenceSignalType.OVERDUE_CLUSTER],
    generate: (signals): Recommendation | null => {
      const signal = signals.find((s) => s.type === IntelligenceSignalType.OVERDUE_CLUSTER);
      if (!signal) return null;

      return {
        id: `rec-overdue-${Date.now()}`,
        type: RecommendationType.RECOVERY_PLAN,
        severity: signal.severity,
        title: 'Staged Overdue Recovery',
        message: 'Overdue tasks are clustering. Select 2 highest-impact items and reschedule the remainder.',
        rationale: signal.explanation,
        relatedTaskIds: signal.evidence.taskIds,
        suggestedAction: {
          type: 'RECOVERY_PLAN',
          payload: { targetCount: 2 },
        },
      };
    },
  },

  // 5. Estimation Drift -> Adjust Estimate
  {
    id: 'rule-estimation-drift',
    triggerSignalTypes: [IntelligenceSignalType.ESTIMATION_DRIFT],
    generate: (signals): Recommendation | null => {
      const signal = signals.find((s) => s.type === IntelligenceSignalType.ESTIMATION_DRIFT);
      if (!signal) return null;

      return {
        id: `rec-drift-${Date.now()}`,
        type: RecommendationType.ADJUST_ESTIMATE,
        severity: signal.severity,
        title: 'Buffer Time Estimates',
        message: 'Actual execution duration is systematically exceeding planned time.',
        rationale: signal.explanation,
        suggestedAction: {
          type: 'ADJUST_ESTIMATE',
          payload: { bufferPercent: 25 },
        },
      };
    },
  },

  // 6. Healthy Momentum -> Celebrate Progress
  {
    id: 'rule-healthy-momentum',
    triggerSignalTypes: [IntelligenceSignalType.HEALTHY_MOMENTUM],
    generate: (signals): Recommendation | null => {
      const signal = signals.find((s) => s.type === IntelligenceSignalType.HEALTHY_MOMENTUM);
      if (!signal) return null;

      return {
        id: `rec-momentum-${Date.now()}`,
        type: RecommendationType.CELEBRATE_PROGRESS,
        severity: SignalSeverity.INFO,
        title: 'Steady Operational Momentum',
        message: 'Your execution velocity matches planned capacity. Keep up this balanced pace!',
        rationale: signal.explanation,
      };
    },
  },
];
