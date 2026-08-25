import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReminderDto, UpdateReminderDto, SnoozeReminderDto } from '@domate/contracts';
import { ReminderStatus } from '@domate/types';
import { addMinutes } from '@domate/utils';

@Injectable()
export class RemindersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateReminderDto) {
    return this.prisma.reminder.create({
      data: {
        userId,
        title: dto.title,
        description: dto.description,
        remindAt: dto.remindAt,
        priority: dto.priority as any,
        taskId: dto.taskId,
        eventId: dto.eventId,
        recurrence: dto.recurrence as any,
        recurrenceRule: dto.recurrenceRule,
        status: ReminderStatus.SCHEDULED,
      },
    });
  }

  async findAll(userId: string) {
    return this.prisma.reminder.findMany({
      where: { userId },
      orderBy: { remindAt: 'asc' },
      include: { task: true },
    });
  }

  async findOne(userId: string, id: string) {
    const reminder = await this.prisma.reminder.findFirst({
      where: { id, userId },
      include: { task: true },
    });
    if (!reminder) {
      throw new NotFoundException('Reminder not found');
    }
    return reminder;
  }

  async update(userId: string, id: string, dto: UpdateReminderDto) {
    const existing = await this.prisma.reminder.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException('Reminder not found');
    }

    return this.prisma.reminder.update({
      where: { id },
      data: {
        ...dto,
        priority: dto.priority as any,
        recurrence: dto.recurrence as any,
      },
    });
  }

  async snooze(userId: string, id: string, dto: SnoozeReminderDto) {
    const existing = await this.prisma.reminder.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException('Reminder not found');
    }

    const snoozedUntil = addMinutes(new Date(), dto.minutes ?? 15);

    return this.prisma.reminder.update({
      where: { id },
      data: {
        status: ReminderStatus.SNOOZED,
        snoozedUntil,
        snoozeCount: existing.snoozeCount + 1,
      },
    });
  }

  async dismiss(userId: string, id: string) {
    const existing = await this.prisma.reminder.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException('Reminder not found');
    }

    return this.prisma.reminder.update({
      where: { id },
      data: { status: ReminderStatus.DISMISSED },
    });
  }

  async delete(userId: string, id: string) {
    const existing = await this.prisma.reminder.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException('Reminder not found');
    }

    await this.prisma.reminder.delete({ where: { id } });
    return { message: 'Reminder deleted successfully' };
  }
}
