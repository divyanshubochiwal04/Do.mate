export enum IntelligenceSignalType {
  OVERLOADED_DAY = 'OVERLOADED_DAY',
  PRIORITY_CONFLICT = 'PRIORITY_CONFLICT',
  OVERDUE_CLUSTER = 'OVERDUE_CLUSTER',
  LOW_COMPLETION_RATE = 'LOW_COMPLETION_RATE',
  ESTIMATION_DRIFT = 'ESTIMATION_DRIFT',
  REPEATED_RESCHEDULE = 'REPEATED_RESCHEDULE',
  FOCUS_FRAGMENTATION = 'FOCUS_FRAGMENTATION',
  CONSISTENCY_DROP = 'CONSISTENCY_DROP',
  HEALTHY_MOMENTUM = 'HEALTHY_MOMENTUM',
  BLOCKED_WORK_RATIO = 'BLOCKED_WORK_RATIO',
}

export enum SignalSeverity {
  INFO = 'INFO',
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

export interface SignalEvidence {
  taskIds?: string[];
  dates?: string[];
  metrics?: Record<string, number | string>;
}

export interface IntelligenceSignal {
  type: IntelligenceSignalType;
  severity: SignalSeverity;
  confidence: number; // 0.0 to 1.0
  evidence: SignalEvidence;
  explanation: string;
}

export enum DayPlanHealthStatus {
  EXCELLENT = 'EXCELLENT',
  HEALTHY = 'HEALTHY',
  AT_RISK = 'AT_RISK',
  OVERLOADED = 'OVERLOADED',
  RECOVERY_NEEDED = 'RECOVERY_NEEDED',
}

export interface DayPlanHealth {
  status: DayPlanHealthStatus;
  score: number; // 0 to 100
  reasons: string[];
  metrics: {
    totalPlannedMinutes: number;
    completedMinutes: number;
    remainingMinutes: number;
    completionPercentage: number;
    activeTaskCount: number;
    highUrgentTaskCount: number;
    blockedTaskCount: number;
    overdueTaskCount: number;
    replanCount: number;
  };
}

export enum RecommendationType {
  REPLAN_DAY = 'REPLAN_DAY',
  REDUCE_SCOPE = 'REDUCE_SCOPE',
  FOCUS_TOP_TASKS = 'FOCUS_TOP_TASKS',
  RESOLVE_BLOCKER = 'RESOLVE_BLOCKER',
  ADJUST_ESTIMATE = 'ADJUST_ESTIMATE',
  REVIEW_PRIORITIES = 'REVIEW_PRIORITIES',
  RECOVERY_PLAN = 'RECOVERY_PLAN',
  CELEBRATE_PROGRESS = 'CELEBRATE_PROGRESS',
}

export interface RecommendationSuggestedAction {
  type: string;
  payload: Record<string, unknown>;
}

export interface Recommendation {
  id: string;
  type: RecommendationType;
  severity: SignalSeverity;
  title: string;
  message: string;
  rationale: string;
  relatedTaskIds?: string[];
  suggestedAction?: RecommendationSuggestedAction;
}

export interface DailyIntelligenceResponse {
  date: string;
  dayPlanHealth: DayPlanHealth;
  signals: IntelligenceSignal[];
  recommendations: Recommendation[];
  summary: string;
}

export interface WeeklyTrendMetrics {
  completionRatePercent: number;
  totalCompletedTasks: number;
  totalPlannedTasks: number;
  overdueCount: number;
  replanFrequency: number;
}

export interface WeeklyIntelligenceResponse {
  timeframe: string; // e.g. "2026-W34"
  completionTrend: {
    currentWeek: number;
    previousWeek: number;
    direction: 'UP' | 'DOWN' | 'STABLE';
  };
  overdueTrend: {
    count: number;
    isClustered: boolean;
  };
  planningTrend: {
    averageDailyMinutes: number;
    replanFrequency: number;
  };
  strongestDay?: string;
  weakestDay?: string;
  recurringIssues: string[];
  improvements: string[];
  summary: string;
  signals: IntelligenceSignal[];
  recommendations: Recommendation[];
}
