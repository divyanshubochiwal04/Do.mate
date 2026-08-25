import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TasksService } from './tasks.service';
import { SubtasksService } from './subtasks.service';
import { DependenciesService } from './dependencies.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  createTaskSchema,
  updateTaskSchema,
  queryTasksSchema,
  createSubtaskSchema,
  updateSubtaskSchema,
  createDependencySchema,
  markTaskBlockedSchema,
  CreateTaskDto,
  UpdateTaskDto,
  QueryTasksDto,
  CreateSubtaskDto,
  UpdateSubtaskDto,
  CreateDependencyDto,
  MarkTaskBlockedDto,
} from '@domate/contracts';

@ApiTags('Tasks')
@Controller('tasks')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TasksController {
  constructor(
    private readonly tasksService: TasksService,
    private readonly subtasksService: SubtasksService,
    private readonly dependenciesService: DependenciesService
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new task' })
  async create(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(createTaskSchema)) dto: CreateTaskDto
  ) {
    return this.tasksService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List and filter tasks with pagination' })
  async findAll(
    @CurrentUser('sub') userId: string,
    @Query(new ZodValidationPipe(queryTasksSchema)) query: QueryTasksDto
  ) {
    return this.tasksService.findAll(userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get task by ID with dependencies and activity' })
  async findOne(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.tasksService.findOne(userId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a task' })
  async update(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateTaskSchema)) dto: UpdateTaskDto
  ) {
    return this.tasksService.update(userId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a task' })
  async delete(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.tasksService.delete(userId, id);
  }

  // Subtasks
  @Post(':id/subtasks')
  @ApiOperation({ summary: 'Add subtask to task' })
  async addSubtask(
    @CurrentUser('sub') userId: string,
    @Param('id') taskId: string,
    @Body(new ZodValidationPipe(createSubtaskSchema)) dto: CreateSubtaskDto
  ) {
    return this.subtasksService.create(userId, taskId, dto);
  }

  @Patch('subtasks/:subtaskId')
  @ApiOperation({ summary: 'Update a subtask' })
  async updateSubtask(
    @CurrentUser('sub') userId: string,
    @Param('subtaskId') subtaskId: string,
    @Body(new ZodValidationPipe(updateSubtaskSchema)) dto: UpdateSubtaskDto
  ) {
    return this.subtasksService.update(userId, subtaskId, dto);
  }

  @Delete('subtasks/:subtaskId')
  @ApiOperation({ summary: 'Delete a subtask' })
  async deleteSubtask(
    @CurrentUser('sub') userId: string,
    @Param('subtaskId') subtaskId: string
  ) {
    return this.subtasksService.delete(userId, subtaskId);
  }

  // Dependencies
  @Post('dependencies')
  @ApiOperation({ summary: 'Create task dependency relationship' })
  async createDependency(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(createDependencySchema)) dto: CreateDependencyDto
  ) {
    return this.dependenciesService.createDependency(userId, dto);
  }

  @Delete('dependencies/:sourceId/:targetId')
  @ApiOperation({ summary: 'Remove dependency relationship' })
  async removeDependency(
    @CurrentUser('sub') userId: string,
    @Param('sourceId') sourceId: string,
    @Param('targetId') targetId: string
  ) {
    return this.dependenciesService.removeDependency(userId, sourceId, targetId);
  }

  @Post(':id/block')
  @ApiOperation({ summary: 'Mark task as blocked with reason' })
  async markBlocked(
    @CurrentUser('sub') userId: string,
    @Param('id') taskId: string,
    @Body(new ZodValidationPipe(markTaskBlockedSchema)) dto: MarkTaskBlockedDto
  ) {
    return this.dependenciesService.markBlocked(userId, taskId, dto);
  }

  @Post(':id/unblock')
  @ApiOperation({ summary: 'Resolve blocker for task' })
  async resolveBlocker(
    @CurrentUser('sub') userId: string,
    @Param('id') taskId: string
  ) {
    return this.dependenciesService.resolveBlocker(userId, taskId);
  }
}
