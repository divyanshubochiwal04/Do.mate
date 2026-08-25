import { Module } from '@nestjs/common';
import { DayPlansService } from './day-plans.service';
import { DayPlansController } from './day-plans.controller';
import { TasksModule } from '../tasks/tasks.module';

@Module({
  imports: [TasksModule],
  controllers: [DayPlansController],
  providers: [DayPlansService],
  exports: [DayPlansService],
})
export class DayPlansModule {}
