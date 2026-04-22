import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AppConfigService } from '../config/app-config.service';
import { ClickhouseService } from './services/clickhouse.service';
import { RedisService } from './services/redis.service';

@Global()
@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        uri: config.mongodbUri,
      }),
    }),
  ],
  providers: [ClickhouseService, RedisService],
  exports: [MongooseModule, ClickhouseService, RedisService],
})
export class DatabaseModule {}
