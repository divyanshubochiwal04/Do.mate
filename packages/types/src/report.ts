export enum ReportTimeframe {
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
  CUSTOM = 'CUSTOM',
}

export interface ProductivityMetrics {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  blockedTasks: number;
  completionRatePercent: number;
  estimatedVsActualMinutes: {
    estimated: number;
    actual: number;
  };
  topBlockers: Array<{
    reason: string;
    count: number;
  }>;
}

export interface ReportSummary {
  userId: string;
  timeframe: ReportTimeframe;
  startDate: string;
  endDate: string;
  metrics: ProductivityMetrics;
  generatedAt: Date;
}
