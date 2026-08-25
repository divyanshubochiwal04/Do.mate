import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

export interface HealthStatus {
  status: 'UP' | 'DOWN';
  timestamp: string;
  uptimeSeconds: number;
}

export interface ReadinessStatus extends HealthStatus {
  database: 'UP' | 'DOWN';
  redis: 'UP' | 'STANDALONE_MEMORY' | 'DOWN';
}

@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  getLiveness(): HealthStatus {
    return {
      status: 'UP',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    };
  }

  async getReadiness(): Promise<ReadinessStatus> {
    let databaseStatus: 'UP' | 'DOWN' = 'DOWN';
    let redisStatus: 'UP' | 'STANDALONE_MEMORY' | 'DOWN' = 'STANDALONE_MEMORY';

    try {
      await this.prisma.$queryRaw`SELECT 1`;
      databaseStatus = 'UP';
    } catch {
      databaseStatus = 'DOWN';
    }

    const redisClient = this.redis.getClient();
    if (redisClient) {
      try {
        if (redisClient.status === 'ready') {
          redisStatus = 'UP';
        } else {
          redisStatus = 'STANDALONE_MEMORY';
        }
      } catch {
        redisStatus = 'DOWN';
      }
    } else {
      redisStatus = 'STANDALONE_MEMORY';
    }

    const isReady = databaseStatus === 'UP';
    const response: ReadinessStatus = {
      status: isReady ? 'UP' : 'DOWN',
      database: databaseStatus,
      redis: redisStatus,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    };

    if (!isReady) {
      throw new ServiceUnavailableException(response);
    }

    return response;
  }
}
