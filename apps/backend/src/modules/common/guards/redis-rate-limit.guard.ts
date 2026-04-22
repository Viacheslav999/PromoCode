import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { RATE_LIMIT_METADATA_KEY, type RateLimitOptions } from '../decorators/rate-limit.decorator';
import { RedisService } from '../../database/services/redis.service';
import type { JwtAccessPayload } from '../../auth/types/jwt-payload.type';
import { AppConfigService } from '../../config/app-config.service';

type RateLimitRequest = Request & {
  user?: JwtAccessPayload;
  body?: Record<string, unknown>;
};

@Injectable()
export class RedisRateLimitGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly redisService: RedisService,
    private readonly config: AppConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const options = this.reflector.getAllAndOverride<RateLimitOptions>(
      RATE_LIMIT_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!options) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RateLimitRequest>();
    const identity = this.resolveIdentity(request, options.keyPrefix);
    const rateLimitKey = `rate-limit:${options.keyPrefix}:${identity}`;
    const limit = this.config[options.limitConfigKey];
    const windowTtlSeconds = this.config[options.ttlConfigKey];
    const { current, ttlSeconds } = await this.redisService.consumeRateLimit(
      rateLimitKey,
      windowTtlSeconds,
    );

    if (current > limit) {
      throw new HttpException(
        `Too many requests for ${options.keyPrefix}. Retry in ${ttlSeconds} seconds.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }

  private resolveIdentity(request: RateLimitRequest, keyPrefix: string): string {
    if (keyPrefix === 'login') {
      const email = typeof request.body?.email === 'string' ? request.body.email.toLowerCase() : 'anonymous';
      return `${request.ip}:${email}`;
    }

    const userId = request.user?.sub ?? 'anonymous';
    return `${request.ip}:${userId}`;
  }
}
