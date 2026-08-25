import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCalendarEventDto, QueryCalendarDto } from '@domate/contracts';
import { CalendarEventType, CalendarItem } from '@domate/types';

@Injectable()
export class CalendarService {
  constructor(private readonly prisma: PrismaService) {}

  async getUnifiedCalendarItems(userId: string, query: QueryCalendarDto): Promise<CalendarItem[]> {
    const { start, end } = query;

    // 1. Fetch custom events
    const customEvents = await this.prisma.calendarEvent.findMany({
      where: {
        userId,
        start: { gte: start, lte: end },
      },
    });

    // 2. Fetch tasks with due dates in range
    const tasks = await this.prisma.task.findMany({
      where: {
        userId,
        dueDate: { gte: start, lte: end },
      },
    });

    // 3. Fetch reminders in range
    const reminders = await this.prisma.reminder.findMany({
      where: {
        userId,
        remindAt: { gte: start, lte: end },
      },
    });

    const items: CalendarItem[] = [];

    // Map custom events
    for (const event of customEvents) {
      items.push({
        id: event.id,
        userId: event.userId,
        title: event.title,
        description: event.description,
        type: event.type as any,
        start: event.start,
        end: event.end,
        allDay: event.allDay,
        color: event.color,
        referenceId: event.referenceId,
        metadata: event.metadata as any,
        createdAt: event.createdAt,
        updatedAt: event.updatedAt,
      });
    }

    // Map tasks
    for (const task of tasks) {
      if (task.dueDate) {
        items.push({
          id: `task-${task.id}`,
          userId: task.userId,
          title: `[Task] ${task.title}`,
          description: task.description,
          type: CalendarEventType.TASK,
          start: task.dueDate,
          end: task.dueDate,
          allDay: false,
          color: task.isBlocked ? '#ef4444' : '#3b82f6',
          referenceId: task.id,
          metadata: {
            status: task.status,
            priority: task.priority,
            isBlocked: task.isBlocked,
          },
          createdAt: task.createdAt,
          updatedAt: task.updatedAt,
        });
      }
    }

    // Map reminders
    for (const rem of reminders) {
      items.push({
        id: `reminder-${rem.id}`,
        userId: rem.userId,
        title: `[Reminder] ${rem.title}`,
        description: rem.description,
        type: CalendarEventType.REMINDER,
        start: rem.remindAt,
        end: rem.remindAt,
        allDay: false,
        color: '#f59e0b',
        referenceId: rem.id,
        metadata: { status: rem.status },
        createdAt: rem.createdAt,
        updatedAt: rem.updatedAt,
      });
    }

    items.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
    return items;
  }

  async createEvent(userId: string, dto: CreateCalendarEventDto) {
    return this.prisma.calendarEvent.create({
      data: {
        userId,
        title: dto.title,
        description: dto.description,
        type: dto.type as any,
        start: dto.start,
        end: dto.end,
        allDay: dto.allDay ?? false,
        color: dto.color,
        metadata: dto.metadata as any,
      },
    });
  }

  async deleteEvent(userId: string, id: string) {
    const existing = await this.prisma.calendarEvent.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException('Event not found');
    }
    await this.prisma.calendarEvent.delete({ where: { id } });
    return { message: 'Calendar event deleted' };
  }
}
