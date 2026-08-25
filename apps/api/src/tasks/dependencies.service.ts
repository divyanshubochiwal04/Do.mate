import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DependencyType, TaskStatus } from '@domate/types';
import { CreateDependencyDto, MarkTaskBlockedDto } from '@domate/contracts';

@Injectable()
export class DependenciesService {
  private readonly logger = new Logger(DependenciesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async createDependency(userId: string, dto: CreateDependencyDto) {
    if (dto.sourceTaskId === dto.targetTaskId) {
      throw new BadRequestException('A task cannot depend on itself');
    }

    // Verify task ownership
    const [source, target] = await Promise.all([
      this.prisma.task.findFirst({ where: { id: dto.sourceTaskId, userId } }),
      this.prisma.task.findFirst({ where: { id: dto.targetTaskId, userId } }),
    ]);

    if (!source || !target) {
      throw new NotFoundException('One or both tasks not found');
    }

    // Check for circular dependency
    const isCircular = await this.detectCycle(dto.sourceTaskId, dto.targetTaskId);
    if (isCircular) {
      throw new BadRequestException('Cannot create circular dependency chain');
    }

    const dependency = await this.prisma.taskDependency.upsert({
      where: {
        sourceTaskId_targetTaskId_type: {
          sourceTaskId: dto.sourceTaskId,
          targetTaskId: dto.targetTaskId,
          type: dto.type as any,
        },
      },
      update: {},
      create: {
        sourceTaskId: dto.sourceTaskId,
        targetTaskId: dto.targetTaskId,
        type: dto.type as any,
      },
    });

    // If source task blocks target task and source is not completed, mark target as blocked
    if (dto.type === DependencyType.BLOCKS && source.status !== TaskStatus.COMPLETED) {
      await this.prisma.task.update({
        where: { id: dto.targetTaskId },
        data: {
          isBlocked: true,
          blockerReason: `Blocked by: ${source.title}`,
        },
      });
    }

    return dependency;
  }

  async removeDependency(userId: string, sourceTaskId: string, targetTaskId: string) {
    const sourceTask = await this.prisma.task.findFirst({
      where: { id: sourceTaskId, userId },
    });
    if (!sourceTask) {
      throw new NotFoundException('Task not found');
    }

    const dependency = await this.prisma.taskDependency.findFirst({
      where: { sourceTaskId, targetTaskId },
    });

    if (!dependency) {
      throw new NotFoundException('Dependency not found');
    }

    await this.prisma.taskDependency.deleteMany({
      where: { sourceTaskId, targetTaskId },
    });

    // Re-evaluate target task blocker status
    await this.recalculateBlockerState(targetTaskId);

    return { message: 'Dependency removed successfully' };
  }

  async markBlocked(userId: string, taskId: string, dto: MarkTaskBlockedDto) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, userId },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return this.prisma.task.update({
      where: { id: taskId },
      data: {
        isBlocked: true,
        blockerReason: dto.blockerReason,
        status: TaskStatus.BLOCKED,
      },
    });
  }

  async resolveBlocker(userId: string, taskId: string) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, userId },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return this.prisma.task.update({
      where: { id: taskId },
      data: {
        isBlocked: false,
        blockerReason: null,
        status: task.status === TaskStatus.BLOCKED ? TaskStatus.TODO : task.status,
      },
    });
  }

  async handleTaskCompletion(completedTaskId: string) {
    // Find all tasks that were blocked by completedTaskId
    const dependencies = await this.prisma.taskDependency.findMany({
      where: {
        sourceTaskId: completedTaskId,
        type: DependencyType.BLOCKS,
      },
    });

    for (const dep of dependencies) {
      await this.recalculateBlockerState(dep.targetTaskId);
    }
  }

  private async recalculateBlockerState(taskId: string) {
    // Find all blocking dependencies for taskId
    const blockingDeps = await this.prisma.taskDependency.findMany({
      where: {
        targetTaskId: taskId,
        type: DependencyType.BLOCKS,
      },
      include: {
        sourceTask: true,
      },
    });

    const activeBlockers = blockingDeps.filter(
      (d) => d.sourceTask.status !== TaskStatus.COMPLETED
    );

    if (activeBlockers.length === 0) {
      // Auto-unblock!
      await this.prisma.task.update({
        where: { id: taskId },
        data: {
          isBlocked: false,
          blockerReason: null,
          status: TaskStatus.TODO,
        },
      });
      this.logger.log(`Task ${taskId} was automatically unblocked.`);
    } else {
      const reasons = activeBlockers.map((b) => b.sourceTask.title).join(', ');
      await this.prisma.task.update({
        where: { id: taskId },
        data: {
          isBlocked: true,
          blockerReason: `Blocked by: ${reasons}`,
        },
      });
    }
  }

  private async detectCycle(sourceId: string, targetId: string): Promise<boolean> {
    // Check if path exists from targetId to sourceId (DFS)
    const visited = new Set<string>();
    const stack = [targetId];

    while (stack.length > 0) {
      const current = stack.pop()!;
      if (current === sourceId) return true;

      if (!visited.has(current)) {
        visited.add(current);
        const deps = await this.prisma.taskDependency.findMany({
          where: { sourceTaskId: current },
          select: { targetTaskId: true },
        });

        for (const dep of deps) {
          stack.push(dep.targetTaskId);
        }
      }
    }

    return false;
  }
}
