import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { ClickhouseService } from '../database/services/clickhouse.service';
import { RedisService } from '../database/services/redis.service';

type DependencyCheck = {
  status: 'up' | 'down';
  message?: string;
};

export type ReadinessResponse = {
  status: 'ok' | 'degraded';
  timestamp: string;
  dependencies: {
    mongodb: DependencyCheck;
    clickhouse: DependencyCheck;
    redis: DependencyCheck;
  };
};

@Injectable()
export class HealthService {
  constructor(
    @InjectConnection() private readonly mongoConnection: Connection,
    private readonly clickhouseService: ClickhouseService,
    private readonly redisService: RedisService,
  ) {}

  getLiveness(): { status: 'ok'; timestamp: string } {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }

  async getReadiness(): Promise<ReadinessResponse> {
    const [mongodb, clickhouse, redis] = await Promise.all([
      this.checkMongo(),
      this.checkClickhouse(),
      this.checkRedis(),
    ]);

    const dependencies = { mongodb, clickhouse, redis };
    const status =
      mongodb.status === 'up' && clickhouse.status === 'up' && redis.status === 'up'
        ? 'ok'
        : 'degraded';

    return {
      status,
      timestamp: new Date().toISOString(),
      dependencies,
    };
  }

  private async checkMongo(): Promise<DependencyCheck> {
    try {
      await this.mongoConnection.db?.admin().ping();
      return { status: 'up' };
    } catch (error: unknown) {
      return {
        status: 'down',
        message: error instanceof Error ? error.message : 'Unknown MongoDB error',
      };
    }
  }

  private async checkClickhouse(): Promise<DependencyCheck> {
    try {
      const isAvailable = await this.clickhouseService.ping();
      return isAvailable ? { status: 'up' } : { status: 'down', message: 'Unexpected ClickHouse response' };
    } catch (error: unknown) {
      return {
        status: 'down',
        message: error instanceof Error ? error.message : 'Unknown ClickHouse error',
      };
    }
  }

  private async checkRedis(): Promise<DependencyCheck> {
    try {
      const isAvailable = await this.redisService.ping();
      return isAvailable ? { status: 'up' } : { status: 'down', message: 'Unexpected Redis response' };
    } catch (error: unknown) {
      return {
        status: 'down',
        message: error instanceof Error ? error.message : 'Unknown Redis error',
      };
    }
  }
}
