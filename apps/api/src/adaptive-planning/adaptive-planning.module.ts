import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AdaptivePlanningController } from './adaptive-planning.controller';
import { AdaptivePlanningService } from './adaptive-planning.service';
import { ExecutionContextAnalyzer } from './analyzers/execution-context.analyzer';
import { ScheduleDriftAnalyzer } from './analyzers/schedule-drift.analyzer';
import { TaskPriorityScorer } from './ranking/task-priority-scorer';
import { ExecutionOrderService } from './ranking/execution-order.service';
import { PlanSimulatorService } from './simulation/plan-simulator.service';
import { RecoveryPlanService } from './recovery/recovery-plan.service';
import { CarryoverPlannerService } from './recovery/carryover-planner.service';
import { AdaptivePlanDiffService } from './proposals/adaptive-plan-diff.service';
import { AdaptivePlanBuilderService } from './proposals/adaptive-plan-builder.service';

@Module({
  imports: [PrismaModule],
  controllers: [AdaptivePlanningController],
  providers: [
    AdaptivePlanningService,
    ExecutionContextAnalyzer,
    ScheduleDriftAnalyzer,
    TaskPriorityScorer,
    ExecutionOrderService,
    PlanSimulatorService,
    RecoveryPlanService,
    CarryoverPlannerService,
    AdaptivePlanDiffService,
    AdaptivePlanBuilderService,
  ],
  exports: [AdaptivePlanningService],
})
export class AdaptivePlanningModule {}
