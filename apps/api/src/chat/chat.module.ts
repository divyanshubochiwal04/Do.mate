import { Module } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { TaskCommandResolverService } from './task-command-resolver.service';
import { TasksModule } from '../tasks/tasks.module';
import { DayPlansModule } from '../day-plans/day-plans.module';
import { RemindersModule } from '../reminders/reminders.module';
import { AlarmsModule } from '../alarms/alarms.module';
import { ReportsModule } from '../reports/reports.module';

@Module({
  imports: [TasksModule, DayPlansModule, RemindersModule, AlarmsModule, ReportsModule],
  controllers: [ChatController],
  providers: [ChatService, TaskCommandResolverService],
  exports: [ChatService],
})
export class ChatModule {}
