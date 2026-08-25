import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAlarmDto, UpdateAlarmDto } from '@domate/contracts';
import { AlarmStatus } from '@domate/types';

@Injectable()
export class AlarmsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateAlarmDto) {
    return this.prisma.alarm.create({
      data: {
        userId,
        title: dto.title,
        time: dto.time,
        daysOfWeek: dto.daysOfWeek ?? [],
        soundName: dto.soundName,
        vibrate: dto.vibrate ?? true,
        snoozeDurationMinutes: dto.snoozeDurationMinutes ?? 5,
        autoStopMinutes: dto.autoStopMinutes ?? 10,
        taskId: dto.taskId,
        isEnabled: true,
        status: AlarmStatus.ENABLED,
      },
    });
  }

  async findAll(userId: string) {
    return this.prisma.alarm.findMany({
      where: { userId },
      orderBy: { time: 'asc' },
      include: { task: true },
    });
  }

  async findOne(userId: string, id: string) {
    const alarm = await this.prisma.alarm.findFirst({
      where: { id, userId },
      include: { task: true },
    });
    if (!alarm) {
      throw new NotFoundException('Alarm not found');
    }
    return alarm;
  }

  async update(userId: string, id: string, dto: UpdateAlarmDto) {
    const existing = await this.prisma.alarm.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException('Alarm not found');
    }

    return this.prisma.alarm.update({
      where: { id },
      data: {
        ...dto,
        status: dto.isEnabled !== undefined
          ? dto.isEnabled
            ? AlarmStatus.ENABLED
            : AlarmStatus.DISABLED
          : undefined,
      },
    });
  }

  async snooze(userId: string, id: string) {
    const existing = await this.prisma.alarm.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException('Alarm not found');
    }

    return this.prisma.alarm.update({
      where: { id },
      data: {
        status: AlarmStatus.SNOOZED,
        snoozeCount: existing.snoozeCount + 1,
      },
    });
  }

  async dismiss(userId: string, id: string) {
    const existing = await this.prisma.alarm.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException('Alarm not found');
    }

    return this.prisma.alarm.update({
      where: { id },
      data: { status: AlarmStatus.DISMISSED },
    });
  }

  async delete(userId: string, id: string) {
    const existing = await this.prisma.alarm.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException('Alarm not found');
    }

    await this.prisma.alarm.delete({ where: { id } });
    return { message: 'Alarm deleted successfully' };
  }
}
