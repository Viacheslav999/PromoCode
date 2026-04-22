import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { ConfigModule } from './modules/config/config.module';
import { AppConfigService } from './modules/config/app-config.service';
import { DatabaseModule } from './modules/database/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { PromocodesModule } from './modules/promocodes/promocodes.module';
import { OrdersModule } from './modules/orders/orders.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { SyncModule } from './modules/sync/sync.module';
import { HealthModule } from './modules/health/health.module';
import { RedisRateLimitGuard } from './modules/common/guards/redis-rate-limit.guard';

@Module({
  imports: [
    ConfigModule,
    ThrottlerModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => [
        {
          ttl: config.rateLimitTtlMs,
          limit: config.rateLimitLimit,
        },
      ],
    }),
    DatabaseModule,
    SyncModule,
    AuthModule,
    UsersModule,
    PromocodesModule,
    OrdersModule,
    AnalyticsModule,
    HealthModule,
  ],
  providers: [RedisRateLimitGuard],
})
export class AppModule {}
