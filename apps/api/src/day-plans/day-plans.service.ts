import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DependenciesService } from '../tasks/dependencies.service';
import {
  CreateDayPlanDto,
  UpdateDayPlanItemDto,
  ReplanDayDto,
  AddSingleDayPlanItemDto,
} from '@domate/contracts';
import {
  DayPlanStatus,
  DayPlanItemStatus,
  TaskStatus,
} from '@domate/types';
import { formatDateToIsoDateString, addMinutes } from '@domate/utils';

@Injectable()
export class DayPlansService {
  private readonly logger = new Logger(DayPlansService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly dependenciesService: DependenciesService
  ) {}

  async getTodayPlan(userId: string, dateStr?: string) {
    const date = dateStr || formatDateToIsoDateString(new Date());

    let plan = await this.prisma.dayPlan.findUnique({
      where: { userId_date: { userId, date } },
      include: {
        items: {
          orderBy: { order: 'asc' },
          include: { task: true },
        },
      },
    });

    if (!plan) {
      plan = await this.generateAutoDayPlan(userId, date);
    }

    return plan;
  }

  async create(userId: string, dto: CreateDayPlanDto) {
    const existing = await this.prisma.dayPlan.findUnique({
      where: { userId_date: { userId, date: dto.date } },
    });

    if (existing) {
      throw new BadRequestException('A plan already exists for this date. Use replan or update.');
    }

    let totalPlannedMinutes = 0;
    const itemsData = dto.items.map((item, idx) => {
      totalPlannedMinutes += item.estimatedMinutes;
      return {
        taskId: item.taskId,
        order: item.order ?? idx,
        estimatedMinutes: item.estimatedMinutes,
        status: item.status as any,
        startTime: item.startTime,
        endTime: item.endTime,
        notes: item.notes,
      };
    });

    return this.prisma.dayPlan.create({
      data: {
        userId,
        date: dto.date,
        status: DayPlanStatus.ACTIVE,
        targetWorkingHours: dto.targetWorkingHours,
        totalPlannedMinutes,
        items: {
          create: itemsData,
        },
      },
      include: {
        items: { include: { task: true } },
      },
    });
  }

  async addItem(userId: string, dto: AddSingleDayPlanItemDto) {
    const task = await this.prisma.task.findFirst({
      where: { id: dto.taskId, userId },
    });
    if (!task) {
      throw new NotFoundException('Task not found');
    }

    const date = dto.date || formatDateToIsoDateString(new Date());
    let plan = await this.prisma.dayPlan.findUnique({
      where: { userId_date: { userId, date } },
      include: { items: true },
    });

    if (!plan) {
      plan = await this.generateAutoDayPlan(userId, date);
    }

    if (!plan) {
      throw new BadRequestException('Could not find or generate a day plan for this date');
    }

    const existingItem = plan.items.find((i) => i.taskId === dto.taskId);
    if (existingItem) {
      return existingItem;
    }

    const duration = dto.estimatedMinutes || task.estimatedDurationMinutes || 30;
    const order = plan.items.length;

    const newItem = await this.prisma.dayPlanItem.create({
      data: {
        planId: plan.id,
        taskId: task.id,
        order,
        estimatedMinutes: duration,
        status: DayPlanItemStatus.SCHEDULED,
      },
      include: { task: true },
    });

    await this.prisma.dayPlan.update({
      where: { id: plan.id },
      data: { totalPlannedMinutes: { increment: duration } },
    });

    return newItem;
  }

  async deleteItem(userId: string, itemId: string) {
    const item = await this.prisma.dayPlanItem.findUnique({
      where: { id: itemId },
      include: { plan: true },
    });

    if (!item || item.plan.userId !== userId) {
      throw new NotFoundException('Day plan item not found');
    }

    await this.prisma.dayPlanItem.delete({
      where: { id: itemId },
    });

    await this.prisma.dayPlan.update({
      where: { id: item.planId },
      data: {
        totalPlannedMinutes: {
          decrement: Math.min(item.plan.totalPlannedMinutes, item.estimatedMinutes),
        },
      },
    });

    return { message: 'Item removed from day plan' };
  }

  async updateItem(userId: string, itemId: string, dto: UpdateDayPlanItemDto) {
    const item = await this.prisma.dayPlanItem.findUnique({
      where: { id: itemId },
      include: { plan: true, task: true },
    });

    if (!item || item.plan.userId !== userId) {
      throw new NotFoundException('Day plan item not found');
    }

    const isCompleting =
      dto.status === DayPlanItemStatus.COMPLETED || (dto as any).isCompleted === true;

    const { isCompleted: _isCompleted, ...safeDto } = dto as any;

    const updated = await this.prisma.dayPlanItem.update({
      where: { id: itemId },
      data: {
        ...safeDto,
        status: isCompleting ? (DayPlanItemStatus.COMPLETED as any) : dto.status ? (dto.status as any) : undefined,
      },
    });

    if (isCompleting) {
      await this.prisma.task.update({
        where: { id: item.taskId },
        data: {
          status: TaskStatus.COMPLETED,
          completedAt: new Date(),
        },
      });

      // Update plan totalCompletedMinutes
      await this.prisma.dayPlan.update({
        where: { id: item.planId },
        data: {
          totalCompletedMinutes: {
            increment: updated.actualMinutes || updated.estimatedMinutes,
          },
        },
      });

      // Auto-unblock downstream dependencies
      await this.dependenciesService.handleTaskCompletion(item.taskId);
    }

    return updated;
  }

  async replan(userId: string, dto: ReplanDayDto) {
    let plan = await this.prisma.dayPlan.findUnique({
      where: { userId_date: { userId, date: dto.date } },
      include: { items: { include: { task: true } } },
    });

    if (!plan) {
      plan = (await this.generateAutoDayPlan(userId, dto.date)) as any;
    }

    if (!plan) {
      throw new NotFoundException('Could not generate or replan day plan');
    }

    // Keep completed items, re-order pending items
    const completedItems = plan.items.filter((i) => i.status === DayPlanItemStatus.COMPLETED);
    const completedTaskIds = new Set(completedItems.map((i) => i.taskId));

    // Fetch executable tasks (not blocked, not completed)
    const executableTasks = await this.prisma.task.findMany({
      where: {
        userId,
        status: { notIn: [TaskStatus.COMPLETED] },
        isBlocked: false,
        id: { notIn: Array.from(completedTaskIds) },
      },
      orderBy: [{ priority: 'desc' }, { dueDate: 'asc' }],
      take: 10,
    });

    // Delete uncompleted items and rebuild remaining schedule
    await this.prisma.dayPlanItem.deleteMany({
      where: {
        planId: plan.id,
        status: { not: DayPlanItemStatus.COMPLETED },
      },
    });

    let currentOrder = completedItems.length;
    let scheduledTime = new Date();

    for (const task of executableTasks) {
      const duration = task.estimatedDurationMinutes || 45;
      const endTime = addMinutes(scheduledTime, duration);

      await this.prisma.dayPlanItem.create({
        data: {
          planId: plan.id,
          taskId: task.id,
          order: currentOrder++,
          estimatedMinutes: duration,
          startTime: scheduledTime,
          endTime,
          status: DayPlanItemStatus.SCHEDULED,
        },
      });

      scheduledTime = endTime;
    }

    this.logger.log(`Day plan replanned for user ${userId} on date ${dto.date}: ${dto.reason}`);

    return this.prisma.dayPlan.findUnique({
      where: { id: plan.id },
      include: { items: { orderBy: { order: 'asc' }, include: { task: true } } },
    });
  }

  private async generateAutoDayPlan(userId: string, date: string) {
    const targetHours = 8;
    const maxMinutes = targetHours * 60;

    // Select candidate tasks
    const tasks = await this.prisma.task.findMany({
      where: {
        userId,
        status: { in: [TaskStatus.TODO, TaskStatus.IN_PROGRESS] },
        isBlocked: false,
      },
      orderBy: [
        { priority: 'desc' },
        { dueDate: 'asc' },
        { createdAt: 'asc' },
      ],
      take: 15,
    });

    let plannedMinutes = 0;
    const selectedTasks: any[] = [];

    for (const task of tasks) {
      const duration = task.estimatedDurationMinutes || 45;
      if (plannedMinutes + duration <= maxMinutes) {
        selectedTasks.push({ task, duration });
        plannedMinutes += duration;
      }
    }

    const plan = await this.prisma.dayPlan.upsert({
      where: {
        userId_date: { userId, date },
      },
      update: {
        targetWorkingHours: targetHours,
        totalPlannedMinutes: plannedMinutes,
      },
      create: {
        userId,
        date,
        status: DayPlanStatus.ACTIVE,
        targetWorkingHours: targetHours,
        totalPlannedMinutes: plannedMinutes,
      },
    });

    await this.prisma.dayPlanItem.deleteMany({
      where: {
        planId: plan.id,
        status: { not: DayPlanItemStatus.COMPLETED },
      },
    });

    let startTime = new Date();
    // Default morning start (e.g. 09:00)
    startTime.setHours(9, 0, 0, 0);

    for (let i = 0; i < selectedTasks.length; i++) {
      const { task, duration } = selectedTasks[i];
      const endTime = addMinutes(startTime, duration);

      await this.prisma.dayPlanItem.create({
        data: {
          planId: plan.id,
          taskId: task.id,
          order: i,
          estimatedMinutes: duration,
          startTime,
          endTime,
          status: DayPlanItemStatus.SCHEDULED,
        },
      });

      startTime = endTime;
    }

    return this.prisma.dayPlan.findUnique({
      where: { id: plan.id },
      include: { items: { orderBy: { order: 'asc' }, include: { task: true } } },
    });
  }
}
