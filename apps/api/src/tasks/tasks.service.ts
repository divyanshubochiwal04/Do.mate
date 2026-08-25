import {
  Injectable,
  NotFoundException,
  Logger,
  Optional,
  Inject,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DependenciesService } from './dependencies.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { CreateTaskDto, UpdateTaskDto, QueryTasksDto } from '@domate/contracts';
import { createPaginatedResponse } from '@domate/utils';
import { TaskStatus } from '@domate/types';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly dependenciesService: DependenciesService,
    @Optional() @Inject(RealtimeGateway) private readonly realtime?: RealtimeGateway
  ) {}

  async create(userId: string, dto: CreateTaskDto) {
    const task = await this.prisma.task.create({
      data: {
        userId,
        title: dto.title,
        description: dto.description,
        priority: dto.priority as any,
        status: dto.status as any,
        assigneeId: dto.assigneeId,
        projectId: dto.projectId,
        tags: dto.tags ?? [],
        labels: dto.labels ?? [],
        startDate: dto.startDate,
        dueDate: dto.dueDate,
        estimatedDurationMinutes: dto.estimatedDurationMinutes,
        parentTaskId: dto.parentTaskId,
      },
    });

    await this.logActivity(task.id, userId, 'CREATED', 'task', null, task.title);

    if (this.realtime) {
      this.realtime.sendToUser(userId, 'task.created', task);
    }

    return task;
  }

  async findAll(userId: string, query: QueryTasksDto) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 20));
    const skip = (page - 1) * limit;

    const where: any = { userId };

    if (query.status) where.status = query.status;
    if (query.priority) where.priority = query.priority;
    if (query.assigneeId) where.assigneeId = query.assigneeId;
    if (query.projectId) where.projectId = query.projectId;
    if (query.isBlocked !== undefined) where.isBlocked = query.isBlocked;
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.dueDateFrom || query.dueDateTo) {
      where.dueDate = {};
      if (query.dueDateFrom) where.dueDate.gte = query.dueDateFrom;
      if (query.dueDateTo) where.dueDate.lte = query.dueDateTo;
    }

    const [tasks, total] = await Promise.all([
      this.prisma.task.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ dueDate: 'asc' }, { priority: 'desc' }, { createdAt: 'desc' }],
        include: {
          subtasks: true,
          incomingDependencies: { include: { sourceTask: true } },
          outgoingDependencies: { include: { targetTask: true } },
        },
      }),
      this.prisma.task.count({ where }),
    ]);

    return createPaginatedResponse(tasks, total, page, limit);
  }

  async findOne(userId: string, id: string) {
    const task = await this.prisma.task.findFirst({
      where: { id, userId },
      include: {
        subtasks: { orderBy: { order: 'asc' } },
        incomingDependencies: { include: { sourceTask: true } },
        outgoingDependencies: { include: { targetTask: true } },
        activities: { orderBy: { createdAt: 'desc' }, take: 20 },
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }
    return task;
  }

  async update(userId: string, id: string, dto: UpdateTaskDto) {
    const existing = await this.prisma.task.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new NotFoundException('Task not found');
    }

    const isCompleting =
      dto.status === TaskStatus.COMPLETED && existing.status !== TaskStatus.COMPLETED;

    const updated = await this.prisma.task.update({
      where: { id },
      data: {
        ...dto,
        priority: dto.priority as any,
        status: dto.status as any,
        completedAt: isCompleting ? new Date() : dto.status ? null : undefined,
      },
    });

    await this.logActivity(id, userId, 'UPDATED', 'task', existing.status, updated.status);

    if (isCompleting) {
      await this.dependenciesService.handleTaskCompletion(id);
      await this.prisma.dayPlanItem.updateMany({
        where: { taskId: id, status: { not: TaskStatus.COMPLETED as any } },
        data: { status: TaskStatus.COMPLETED as any },
      });
    }

    if (this.realtime) {
      this.realtime.sendToUser(userId, 'task.updated', updated);
    }

    return updated;
  }

  async delete(userId: string, id: string) {
    const existing = await this.prisma.task.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new NotFoundException('Task not found');
    }

    await this.prisma.task.delete({ where: { id } });

    if (this.realtime) {
      this.realtime.sendToUser(userId, 'task.deleted', { id });
    }

    return { message: 'Task deleted successfully' };
  }

  private async logActivity(
    taskId: string,
    userId: string,
    action: string,
    field?: string,
    oldValue?: string | null,
    newValue?: string | null
  ) {
    try {
      await this.prisma.taskActivity.create({
        data: {
          taskId,
          userId,
          action,
          field,
          oldValue: oldValue ? String(oldValue) : null,
          newValue: newValue ? String(newValue) : null,
        },
      });
    } catch (err) {
      this.logger.warn(`Failed to log task activity: ${(err as Error).message}`);
    }
  }
}
