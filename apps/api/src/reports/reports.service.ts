import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GenerateReportQueryDto } from '@domate/contracts';
import { TaskStatus, ReportTimeframe, ReportSummary } from '@domate/types';
import { calculatePercentage, formatDateToIsoDateString } from '@domate/utils';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async generateReport(userId: string, query: GenerateReportQueryDto): Promise<ReportSummary> {
    const timeframe = query.timeframe || ReportTimeframe.WEEKLY;
    const now = new Date();

    let startDate: Date;
    if (query.startDate) {
      startDate = new Date(query.startDate);
    } else {
      startDate = new Date();
      if (timeframe === ReportTimeframe.DAILY) {
        startDate.setDate(now.getDate() - 1);
      } else if (timeframe === ReportTimeframe.MONTHLY) {
        startDate.setMonth(now.getMonth() - 1);
      } else {
        startDate.setDate(now.getDate() - 7);
      }
    }

    const endDate = query.endDate ? new Date(query.endDate) : now;

    const where: any = {
      userId,
      createdAt: { gte: startDate, lte: endDate },
    };
    if (query.projectId) where.projectId = query.projectId;

    const tasks = await this.prisma.task.findMany({
      where,
    });

    const totalTasks = tasks.length;
    let completedTasks = 0;
    let pendingTasks = 0;
    let overdueTasks = 0;
    let blockedTasks = 0;
    let totalEstimatedMinutes = 0;
    let totalActualMinutes = 0;
    const blockerCountMap: Record<string, number> = {};

    for (const task of tasks) {
      if (task.status === TaskStatus.COMPLETED) {
        completedTasks++;
      } else {
        pendingTasks++;
        if (task.dueDate && task.dueDate < now) {
          overdueTasks++;
        }
      }

      if (task.isBlocked) {
        blockedTasks++;
        const reason = task.blockerReason || 'Unspecified blocker';
        blockerCountMap[reason] = (blockerCountMap[reason] || 0) + 1;
      }

      totalEstimatedMinutes += task.estimatedDurationMinutes || 0;
      totalActualMinutes += task.actualDurationMinutes || 0;
    }

    const completionRatePercent = calculatePercentage(completedTasks, totalTasks);

    const topBlockers = Object.entries(blockerCountMap)
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      userId,
      timeframe,
      startDate: formatDateToIsoDateString(startDate),
      endDate: formatDateToIsoDateString(endDate),
      metrics: {
        totalTasks,
        completedTasks,
        pendingTasks,
        overdueTasks,
        blockedTasks,
        completionRatePercent,
        estimatedVsActualMinutes: {
          estimated: totalEstimatedMinutes,
          actual: totalActualMinutes,
        },
        topBlockers,
      },
      generatedAt: new Date(),
    };
  }
}
