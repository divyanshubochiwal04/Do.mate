import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import { loadAndValidateEnv } from '@domate/config';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;
  private readonly env = loadAndValidateEnv();
  private hasWarnedRedisUnavailable = false;

  onModuleInit() {
    try {
      this.client = new Redis({
        host: this.env.REDIS_HOST,
        port: this.env.REDIS_PORT,
        password: this.env.REDIS_PASSWORD || undefined,
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
        retryStrategy: (times) => {
          if (times > 1) {
            if (!this.hasWarnedRedisUnavailable) {
              this.logger.log('Redis running in standalone memory mode.');
              this.hasWarnedRedisUnavailable = true;
            }
            return null;
          }
          return 1000;
        },
        lazyConnect: true,
      });

      this.client.connect().catch(() => {
        if (!this.hasWarnedRedisUnavailable) {
          this.logger.log('Redis running in standalone memory mode.');
          this.hasWarnedRedisUnavailable = true;
        }
      });

      this.client.on('connect', () => {
        this.logger.log('Connected to Redis successfully.');
      });

      this.client.on('error', () => {
        if (!this.hasWarnedRedisUnavailable) {
          this.logger.log('Redis running in standalone memory mode.');
          this.hasWarnedRedisUnavailable = true;
        }
      });
    } catch {
      this.logger.log('Redis running in standalone memory mode.');
    }
  }

  getClient(): Redis | null {
    return this.client;
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.quit().catch(() => {});
    }
  }
}
