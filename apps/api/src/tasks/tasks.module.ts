import { Module } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { SubtasksService } from './subtasks.service';
import { DependenciesService } from './dependencies.service';
import { TasksController } from './tasks.controller';

@Module({
  controllers: [TasksController],
  providers: [TasksService, SubtasksService, DependenciesService],
  exports: [TasksService, SubtasksService, DependenciesService],
})
export class TasksModule {}
