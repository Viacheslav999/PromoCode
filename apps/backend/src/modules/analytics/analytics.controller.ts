import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type {
  PaginatedResponse,
  PromocodeAnalyticsRow,
  PromoUsageRow,
  UserAnalyticsRow,
} from '@promocode-manager/shared';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AnalyticsService } from './analytics.service';
import { PromocodesAnalyticsQueryDto } from './dto/promocodes-analytics-query.dto';
import { PromoUsagesQueryDto } from './dto/promo-usages-query.dto';
import { UsersAnalyticsQueryDto } from './dto/users-analytics-query.dto';

@ApiTags('Analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('users')
  async users(
    @Query() query: UsersAnalyticsQueryDto,
  ): Promise<PaginatedResponse<UserAnalyticsRow>> {
    return this.analyticsService.getUsersAnalytics(query);
  }

  @Get('promocodes')
  async promocodes(
    @Query() query: PromocodesAnalyticsQueryDto,
  ): Promise<PaginatedResponse<PromocodeAnalyticsRow>> {
    return this.analyticsService.getPromocodesAnalytics(query);
  }

  @Get('promo-usages')
  async promoUsages(
    @Query() query: PromoUsagesQueryDto,
  ): Promise<PaginatedResponse<PromoUsageRow>> {
    return this.analyticsService.getPromoUsages(query);
  }
}
