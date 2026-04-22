import { Injectable, Logger } from '@nestjs/common';
import { ClickhouseService } from '../database/services/clickhouse.service';
import { AppConfigService } from '../config/app-config.service';

type SyncTask = {
  description: string;
  query: string;
  params: Record<string, unknown>;
};

@Injectable()
export class ClickhouseSyncService {
  private readonly logger = new Logger(ClickhouseSyncService.name);

  constructor(
    private readonly clickhouse: ClickhouseService,
    private readonly config: AppConfigService,
  ) {}

  async sync(task: SyncTask): Promise<void> {
    for (let attempt = 1; attempt <= this.config.syncRetryAttempts; attempt += 1) {
      try {
        await this.clickhouse.command(task.query, task.params);
        return;
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(
          `ClickHouse sync failed for ${task.description} on attempt ${attempt}: ${message}`,
        );
        if (attempt === this.config.syncRetryAttempts) {
          return;
        }
        const delay = this.config.syncRetryBaseDelayMs * attempt;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
}
