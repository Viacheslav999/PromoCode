import { BadRequestException, Injectable } from '@nestjs/common';
import type {
  PaginatedResponse,
  PromocodeAnalyticsRow,
  PromoUsageRow,
  UserAnalyticsRow,
} from '@promocode-manager/shared';
import { ClickhouseService } from '../database/services/clickhouse.service';
import { RedisService } from '../database/services/redis.service';
import { AppConfigService } from '../config/app-config.service';
import { toClickhouseDateTime64 } from '../common/utils/date.util';
import { PromocodesAnalyticsQueryDto } from './dto/promocodes-analytics-query.dto';
import { PromoUsagesQueryDto } from './dto/promo-usages-query.dto';
import { UsersAnalyticsQueryDto } from './dto/users-analytics-query.dto';

@Injectable()
export class AnalyticsService {
  private readonly usersSortMap: Record<string, string> = {
    createdAt: 'u.created_at',
    updatedAt: 'u.updated_at',
    email: 'u.email',
    name: 'u.name',
    ordersCount: 'ordersCount',
    totalSpent: 'totalSpent',
    promoUsageCount: 'promoUsageCount',
    uniquePromocodesUsed: 'uniquePromocodesUsed',
  };

  private readonly promocodesSortMap: Record<string, string> = {
    createdAt: 'p.created_at',
    updatedAt: 'p.updated_at',
    code: 'p.code',
    discountPercent: 'p.discount_percent',
    usageCount: 'usageCount',
    totalDiscountGiven: 'totalDiscountGiven',
    totalRevenueAffected: 'totalRevenueAffected',
    uniqueUsers: 'uniqueUsers',
  };

  private readonly promoUsagesSortMap: Record<string, string> = {
    usedAt: 'used_at',
    promocodeCode: 'promocode_code',
    userEmail: 'user_email',
    userName: 'user_name',
    orderAmount: 'order_amount',
    discountAmount: 'discount_amount',
  };

  constructor(
    private readonly clickhouse: ClickhouseService,
    private readonly redis: RedisService,
    private readonly config: AppConfigService,
  ) {}

  async getUsersAnalytics(
    query: UsersAnalyticsQueryDto,
  ): Promise<PaginatedResponse<UserAnalyticsRow>> {
    const sortColumn = this.resolveSort(this.usersSortMap, query.sortBy);
    const cacheKey = `analytics:users:${JSON.stringify(query)}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached) as PaginatedResponse<UserAnalyticsRow>;
    }

    const dateFrom = toClickhouseDateTime64(query.dateFrom);
    const dateTo = toClickhouseDateTime64(query.dateTo);
    const params = {
      dateFrom,
      dateTo,
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
      email: `%${query.email ?? ''}%`,
      name: `%${query.name ?? ''}%`,
      phone: `%${query.phone ?? ''}%`,
      search: `%${query.search ?? ''}%`,
      isActive: query.isActive === undefined ? null : query.isActive ? 1 : 0,
    };

    const baseFrom = `
      FROM users AS u FINAL
      LEFT JOIN (
        SELECT
          user_id,
          count() AS ordersCount,
          sum(final_amount) AS totalSpent
        FROM orders FINAL
        WHERE created_at BETWEEN {dateFrom:DateTime64(3)} AND {dateTo:DateTime64(3)}
        GROUP BY user_id
      ) AS order_stats ON order_stats.user_id = u.user_id
      LEFT JOIN (
        SELECT
          user_id,
          count() AS promoUsageCount,
          uniqExact(promocode_code) AS uniquePromocodesUsed
        FROM promo_usages FINAL
        WHERE used_at BETWEEN {dateFrom:DateTime64(3)} AND {dateTo:DateTime64(3)}
        GROUP BY user_id
      ) AS usage_stats ON usage_stats.user_id = u.user_id
      WHERE
        ({isActive:Nullable(UInt8)} IS NULL OR u.is_active = {isActive:Nullable(UInt8)})
        AND u.email ILIKE {email:String}
        AND u.name ILIKE {name:String}
        AND u.phone ILIKE {phone:String}
        AND (
          {search:String} = '%%'
          OR u.email ILIKE {search:String}
          OR u.name ILIKE {search:String}
          OR u.phone ILIKE {search:String}
        )
    `;

    const [items, totalRows] = await Promise.all([
      this.clickhouse.query<UserAnalyticsRow>(
        `
        SELECT
          u.user_id AS id,
          u.email AS email,
          u.name AS name,
          u.phone AS phone,
          toBool(u.is_active) AS isActive,
          toString(u.created_at) AS createdAt,
          toString(u.updated_at) AS updatedAt,
          toInt32(ifNull(order_stats.ordersCount, 0)) AS ordersCount,
          toFloat64(ifNull(order_stats.totalSpent, 0)) AS totalSpent,
          toInt32(ifNull(usage_stats.promoUsageCount, 0)) AS promoUsageCount,
          toInt32(ifNull(usage_stats.uniquePromocodesUsed, 0)) AS uniquePromocodesUsed
          ${baseFrom}
        ORDER BY ${sortColumn} ${query.sortOrder.toUpperCase()}
        LIMIT {limit:UInt32}
        OFFSET {offset:UInt32}
      `,
        params,
      ),
      this.clickhouse.query<{ total: number }>(
        `SELECT count() AS total ${baseFrom}`,
        params,
      ),
    ]);

    const response = {
      items,
      page: query.page,
      pageSize: query.pageSize,
      total: totalRows[0]?.total ?? 0,
    };

    await this.redis.set(cacheKey, JSON.stringify(response), this.config.analyticsCacheTtlSeconds);
    return response;
  }

  async getPromocodesAnalytics(
    query: PromocodesAnalyticsQueryDto,
  ): Promise<PaginatedResponse<PromocodeAnalyticsRow>> {
    const sortColumn = this.resolveSort(this.promocodesSortMap, query.sortBy);
    const cacheKey = `analytics:promocodes:${JSON.stringify(query)}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached) as PaginatedResponse<PromocodeAnalyticsRow>;
    }

    const dateFrom = toClickhouseDateTime64(query.dateFrom);
    const dateTo = toClickhouseDateTime64(query.dateTo);
    const params = {
      dateFrom,
      dateTo,
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
      code: `%${query.code ?? ''}%`,
      discountPercent: query.discountPercent ?? null,
      search: `%${query.search ?? ''}%`,
      isActive: query.isActive === undefined ? null : query.isActive ? 1 : 0,
    };

    const baseFrom = `
      FROM promocodes AS p FINAL
      LEFT JOIN (
        SELECT
          promocode_id,
          count() AS usageCount,
          sum(discount_amount) AS totalDiscountGiven,
          sum(order_amount) AS totalRevenueAffected,
          uniqExact(user_id) AS uniqueUsers
        FROM promo_usages FINAL
        WHERE used_at BETWEEN {dateFrom:DateTime64(3)} AND {dateTo:DateTime64(3)}
        GROUP BY promocode_id
      ) AS usage_stats ON usage_stats.promocode_id = p.promocode_id
      WHERE
        ({isActive:Nullable(UInt8)} IS NULL OR p.is_active = {isActive:Nullable(UInt8)})
        AND p.code ILIKE {code:String}
        AND ({discountPercent:Nullable(UInt8)} IS NULL OR p.discount_percent = {discountPercent:Nullable(UInt8)})
        AND ({search:String} = '%%' OR p.code ILIKE {search:String})
    `;

    const [items, totalRows] = await Promise.all([
      this.clickhouse.query<PromocodeAnalyticsRow>(
        `
        SELECT
          p.promocode_id AS id,
          p.code AS code,
          toInt32(p.discount_percent) AS discountPercent,
          toInt32(p.total_usage_limit) AS totalUsageLimit,
          toInt32(p.per_user_usage_limit) AS perUserUsageLimit,
          if(isNull(p.valid_from), NULL, toString(p.valid_from)) AS validFrom,
          if(isNull(p.valid_to), NULL, toString(p.valid_to)) AS validTo,
          toBool(p.is_active) AS isActive,
          toString(p.created_at) AS createdAt,
          toString(p.updated_at) AS updatedAt,
          toInt32(ifNull(usage_stats.usageCount, 0)) AS usageCount,
          toFloat64(ifNull(usage_stats.totalDiscountGiven, 0)) AS totalDiscountGiven,
          toFloat64(ifNull(usage_stats.totalRevenueAffected, 0)) AS totalRevenueAffected,
          toInt32(ifNull(usage_stats.uniqueUsers, 0)) AS uniqueUsers
          ${baseFrom}
        ORDER BY ${sortColumn} ${query.sortOrder.toUpperCase()}
        LIMIT {limit:UInt32}
        OFFSET {offset:UInt32}
      `,
        params,
      ),
      this.clickhouse.query<{ total: number }>(
        `SELECT count() AS total ${baseFrom}`,
        params,
      ),
    ]);

    const response = {
      items,
      page: query.page,
      pageSize: query.pageSize,
      total: totalRows[0]?.total ?? 0,
    };

    await this.redis.set(cacheKey, JSON.stringify(response), this.config.analyticsCacheTtlSeconds);
    return response;
  }

  async getPromoUsages(
    query: PromoUsagesQueryDto,
  ): Promise<PaginatedResponse<PromoUsageRow>> {
    const sortColumn = this.resolveSort(this.promoUsagesSortMap, query.sortBy);
    const cacheKey = `analytics:promo-usages:${JSON.stringify(query)}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached) as PaginatedResponse<PromoUsageRow>;
    }

    const dateFrom = toClickhouseDateTime64(query.dateFrom);
    const dateTo = toClickhouseDateTime64(query.dateTo);
    const params = {
      dateFrom,
      dateTo,
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
      promocodeCode: `%${query.promocodeCode ?? ''}%`,
      userEmail: `%${query.userEmail ?? ''}%`,
      userName: `%${query.userName ?? ''}%`,
    };

    const baseFrom = `
      FROM promo_usages FINAL
      WHERE used_at BETWEEN {dateFrom:DateTime64(3)} AND {dateTo:DateTime64(3)}
        AND promocode_code ILIKE {promocodeCode:String}
        AND user_email ILIKE {userEmail:String}
        AND user_name ILIKE {userName:String}
    `;

    const [items, totalRows] = await Promise.all([
      this.clickhouse.query<PromoUsageRow>(
        `
        SELECT
          usage_id AS usageId,
          promocode_id AS promocodeId,
          promocode_code AS promocodeCode,
          user_id AS userId,
          user_email AS userEmail,
          user_name AS userName,
          order_id AS orderId,
          toFloat64(order_amount) AS orderAmount,
          toFloat64(discount_amount) AS discountAmount,
          toString(used_at) AS usedAt
          ${baseFrom}
        ORDER BY ${sortColumn} ${query.sortOrder.toUpperCase()}
        LIMIT {limit:UInt32}
        OFFSET {offset:UInt32}
      `,
        params,
      ),
      this.clickhouse.query<{ total: number }>(
        `SELECT count() AS total ${baseFrom}`,
        params,
      ),
    ]);

    const response = {
      items,
      page: query.page,
      pageSize: query.pageSize,
      total: totalRows[0]?.total ?? 0,
    };

    await this.redis.set(cacheKey, JSON.stringify(response), this.config.analyticsCacheTtlSeconds);
    return response;
  }

  private resolveSort(map: Record<string, string>, sortBy: string): string {
    const column = map[sortBy];
    if (!column) {
      throw new BadRequestException(`Unsupported sortBy value: ${sortBy}`);
    }
    return column;
  }
}
