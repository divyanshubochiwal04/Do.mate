import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { IntelligenceController } from './intelligence.controller';
import { IntelligenceService } from './intelligence.service';
import { WorkloadAnalyzer } from './analyzers/workload.analyzer';
import { PriorityAnalyzer } from './analyzers/priority.analyzer';
import { ExecutionAnalyzer } from './analyzers/execution.analyzer';
import { OverdueAnalyzer } from './analyzers/overdue.analyzer';
import { ScheduleHealthAnalyzer } from './analyzers/schedule-health.analyzer';
import { ConsistencyAnalyzer } from './analyzers/consistency.analyzer';
import { RecommendationEngineService } from './recommendation/recommendation-engine.service';
import { DailyInsightsService } from './reports/daily-insights.service';
import { WeeklyInsightsService } from './reports/weekly-insights.service';

@Module({
  imports: [PrismaModule],
  controllers: [IntelligenceController],
  providers: [
    IntelligenceService,
    WorkloadAnalyzer,
    PriorityAnalyzer,
    ExecutionAnalyzer,
    OverdueAnalyzer,
    ScheduleHealthAnalyzer,
    ConsistencyAnalyzer,
    RecommendationEngineService,
    DailyInsightsService,
    WeeklyInsightsService,
  ],
  exports: [IntelligenceService],
})
export class IntelligenceModule {}
