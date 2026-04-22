import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AppConfigService {
  constructor(private readonly configService: ConfigService) {}

  get port(): number {
    return this.getNumber('PORT', 3000);
  }

  get mongodbUri(): string {
    return this.getString('MONGODB_URI');
  }

  get clickhouseUrl(): string {
    return this.getString('CLICKHOUSE_URL');
  }

  get clickhouseDatabase(): string {
    return this.getString('CLICKHOUSE_DB');
  }

  get clickhouseUser(): string {
    return this.getString('CLICKHOUSE_USER');
  }

  get clickhousePassword(): string {
    return this.getString('CLICKHOUSE_PASSWORD');
  }

  get redisUrl(): string {
    return this.getString('REDIS_URL');
  }

  get jwtAccessSecret(): string {
    return this.getString('JWT_ACCESS_SECRET');
  }

  get jwtRefreshSecret(): string {
    return this.getString('JWT_REFRESH_SECRET');
  }

  get jwtAccessExpiresIn(): string {
    return this.getString('JWT_ACCESS_EXPIRES_IN');
  }

  get jwtRefreshExpiresIn(): string {
    return this.getString('JWT_REFRESH_EXPIRES_IN');
  }

  get corsOrigin(): string {
    return this.getString('CORS_ORIGIN');
  }

  get analyticsCacheTtlSeconds(): number {
    return this.getNumber('ANALYTICS_CACHE_TTL_SECONDS', 60);
  }

  get syncRetryAttempts(): number {
    return this.getNumber('SYNC_RETRY_ATTEMPTS', 3);
  }

  get syncRetryBaseDelayMs(): number {
    return this.getNumber('SYNC_RETRY_BASE_DELAY_MS', 250);
  }

  get applyPromocodeLockTtlMs(): number {
    return this.getNumber('APPLY_PROMOCODE_LOCK_TTL_MS', 5000);
  }

  get rateLimitTtlMs(): number {
    return this.getNumber('RATE_LIMIT_TTL_MS', 60000);
  }

  get rateLimitLimit(): number {
    return this.getNumber('RATE_LIMIT_LIMIT', 20);
  }

  get loginRateLimitTtlSeconds(): number {
    return this.getNumber('LOGIN_RATE_LIMIT_TTL_SECONDS', 60);
  }

  get loginRateLimitLimit(): number {
    return this.getNumber('LOGIN_RATE_LIMIT_LIMIT', 5);
  }

  get applyPromocodeRateLimitTtlSeconds(): number {
    return this.getNumber('APPLY_PROMOCODE_RATE_LIMIT_TTL_SECONDS', 60);
  }

  get applyPromocodeRateLimitLimit(): number {
    return this.getNumber('APPLY_PROMOCODE_RATE_LIMIT_LIMIT', 10);
  }

  private getString(key: string): string {
    const value = this.configService.get<string>(key);
    if (!value) {
      throw new Error(`Missing environment variable ${key}`);
    }
    return value;
  }

  private getNumber(key: string, fallback?: number): number {
    const raw = this.configService.get<string>(key);
    if (!raw) {
      if (fallback === undefined) {
        throw new Error(`Missing environment variable ${key}`);
      }
      return fallback;
    }

    const parsed = Number(raw);
    if (Number.isNaN(parsed)) {
      throw new Error(`Invalid numeric environment variable ${key}`);
    }
    return parsed;
  }
}
