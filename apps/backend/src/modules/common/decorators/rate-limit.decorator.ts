import { SetMetadata } from '@nestjs/common';

export interface RateLimitOptions {
  keyPrefix: string;
  limitConfigKey: 'loginRateLimitLimit' | 'applyPromocodeRateLimitLimit';
  ttlConfigKey: 'loginRateLimitTtlSeconds' | 'applyPromocodeRateLimitTtlSeconds';
}

export const RATE_LIMIT_METADATA_KEY = 'redis-rate-limit-options';

export const RateLimit = (options: RateLimitOptions) =>
  SetMetadata(RATE_LIMIT_METADATA_KEY, options);
