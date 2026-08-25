import { Module } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { TaskCommandResolverService } from './task-command-resolver.service';
import { TasksModule } from '../tasks/tasks.module';
import { DayPlansModule } from '../day-plans/day-plans.module';
import { RemindersModule } from '../reminders/reminders.module';
import { AlarmsModule } from '../alarms/alarms.module';
import { ReportsModule } from '../reports/reports.module';
import { IntelligenceModule } from '../intelligence/intelligence.module';
import { AdaptivePlanningModule } from '../adaptive-planning/adaptive-planning.module';

@Module({
  imports: [
    TasksModule,
    DayPlansModule,
    RemindersModule,
    AlarmsModule,
    ReportsModule,
    IntelligenceModule,
    AdaptivePlanningModule,
  ],
  controllers: [ChatController],
  providers: [ChatService, TaskCommandResolverService],
  exports: [ChatService],
})
export class ChatModule {}
