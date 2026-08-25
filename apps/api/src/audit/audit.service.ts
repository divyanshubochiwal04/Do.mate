import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(
    userId: string,
    action: string,
    resource: string,
    resourceId?: string,
    previousState?: Record<string, unknown>,
    newState?: Record<string, unknown>,
    ipAddress?: string,
    userAgent?: string
  ) {
    try {
      return await this.prisma.auditLog.create({
        data: {
          userId,
          action,
          resource,
          resourceId,
          previousState: previousState as any,
          newState: newState as any,
          ipAddress,
          userAgent,
        },
      });
    } catch (err) {
      this.logger.warn(`Failed to write audit log: ${(err as Error).message}`);
      return null;
    }
  }

  async getLogs(userId: string) {
    return this.prisma.auditLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}
