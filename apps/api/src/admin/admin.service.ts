import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getAllUsers() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: {
            tasksCreated: true,
            dayPlans: true,
            reminders: true,
            alarms: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getPlatformStats() {
    const [totalUsers, totalTasks, totalPlans, totalReminders] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.task.count(),
      this.prisma.dayPlan.count(),
      this.prisma.reminder.count(),
    ]);

    return {
      totalUsers,
      totalTasks,
      totalPlans,
      totalReminders,
    };
  }
}
