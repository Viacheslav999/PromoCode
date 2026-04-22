import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { AppConfigService } from '../../config/app-config.service';

const RELEASE_LOCK_SCRIPT = `
if redis.call("get", KEYS[1]) == ARGV[1] then
  return redis.call("del", KEYS[1])
else
  return 0
end
`;

const RATE_LIMIT_SCRIPT = `
local current = redis.call("INCR", KEYS[1])
if current == 1 then
  redis.call("EXPIRE", KEYS[1], ARGV[1])
end
local ttl = redis.call("TTL", KEYS[1])
return {current, ttl}
`;

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly client: Redis;

  constructor(private readonly config: AppConfigService) {
    this.client = new Redis(config.redisUrl);
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.set(key, value, 'EX', ttlSeconds);
      return;
    }

    await this.client.set(key, value);
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  async delByPattern(pattern: string): Promise<void> {
    const stream = this.client.scanStream({ match: pattern, count: 100 });
    for await (const keys of stream) {
      const typedKeys = keys as string[];
      if (typedKeys.length > 0) {
        await this.client.del(...typedKeys);
      }
    }
  }

  async acquireLock(key: string, value: string, ttlMs: number): Promise<boolean> {
    const result = await this.client.set(key, value, 'PX', ttlMs, 'NX');
    return result === 'OK';
  }

  async releaseLock(key: string, value: string): Promise<void> {
    await this.client.eval(RELEASE_LOCK_SCRIPT, 1, key, value);
  }

  async ping(): Promise<boolean> {
    const result = await this.client.ping();
    return result === 'PONG';
  }

  async consumeRateLimit(
    key: string,
    ttlSeconds: number,
  ): Promise<{ current: number; ttlSeconds: number }> {
    const result = (await this.client.eval(
      RATE_LIMIT_SCRIPT,
      1,
      key,
      String(ttlSeconds),
    )) as [number, number];

    return {
      current: Number(result[0]),
      ttlSeconds: Math.max(Number(result[1]), 0),
    };
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.quit();
  }
}
