import { Global, Module } from '@nestjs/common';
import { ClickhouseSyncService } from './sync.service';

@Global()
@Module({
  providers: [ClickhouseSyncService],
  exports: [ClickhouseSyncService],
})
export class SyncModule {}
