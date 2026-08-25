import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSubtaskDto, UpdateSubtaskDto } from '@domate/contracts';

@Injectable()
export class SubtasksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, taskId: string, dto: CreateSubtaskDto) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, userId },
    });
    if (!task) {
      throw new NotFoundException('Parent task not found');
    }

    return this.prisma.subtask.create({
      data: {
        taskId,
        title: dto.title,
        order: dto.order ?? 0,
        dueDate: dto.dueDate,
      },
    });
  }

  async update(userId: string, subtaskId: string, dto: UpdateSubtaskDto) {
    const subtask = await this.prisma.subtask.findUnique({
      where: { id: subtaskId },
      include: { task: true },
    });

    if (!subtask || subtask.task.userId !== userId) {
      throw new NotFoundException('Subtask not found');
    }

    return this.prisma.subtask.update({
      where: { id: subtaskId },
      data: dto,
    });
  }

  async delete(userId: string, subtaskId: string) {
    const subtask = await this.prisma.subtask.findUnique({
      where: { id: subtaskId },
      include: { task: true },
    });

    if (!subtask || subtask.task.userId !== userId) {
      throw new NotFoundException('Subtask not found');
    }

    await this.prisma.subtask.delete({
      where: { id: subtaskId },
    });

    return { message: 'Subtask deleted successfully' };
  }
}
