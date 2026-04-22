import { Injectable } from '@nestjs/common';
import { createClient, type ClickHouseClient } from '@clickhouse/client';
import { AppConfigService } from '../../config/app-config.service';

@Injectable()
export class ClickhouseService {
  private readonly client: ClickHouseClient;

  constructor(private readonly config: AppConfigService) {
    this.client = createClient({
      url: config.clickhouseUrl,
      database: config.clickhouseDatabase,
      username: config.clickhouseUser,
      password: config.clickhousePassword,
    });
  }

  async query<T>(query: string, queryParams: Record<string, unknown>): Promise<T[]> {
    const result = await this.client.query({
      query,
      format: 'JSONEachRow',
      query_params: queryParams,
    });

    return result.json<T>();
  }

  async command(query: string, queryParams: Record<string, unknown>): Promise<void> {
    await this.client.command({
      query,
      query_params: queryParams,
    });
  }

  async ping(): Promise<boolean> {
    const result = await this.query<{ ping: number }>('SELECT 1 AS ping', {});
    return result[0]?.ping === 1;
  }

  getDatabaseName(): string {
    return this.config.clickhouseDatabase;
  }
}
