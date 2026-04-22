import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RateLimit } from '../common/decorators/rate-limit.decorator';
import { RedisRateLimitGuard } from '../common/guards/redis-rate-limit.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { JwtAccessPayload } from '../auth/types/jwt-payload.type';
import { ApplyPromocodeDto } from './dto/apply-promocode.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderResponseDto } from './dto/order-response.dto';
import { OrdersMapper } from './orders.mapper';
import { OrdersService } from './orders.service';

@ApiTags('Orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  async create(
    @CurrentUser() user: JwtAccessPayload,
    @Body() dto: CreateOrderDto,
  ): Promise<OrderResponseDto> {
    return OrdersMapper.toResponse(await this.ordersService.create(user.sub, dto));
  }

  @Get('my')
  async myOrders(@CurrentUser() user: JwtAccessPayload): Promise<OrderResponseDto[]> {
    const orders = await this.ordersService.getMyOrders(user.sub);
    return orders.map((order) => OrdersMapper.toResponse(order));
  }

  @Post(':id/apply-promocode')
  @UseGuards(RedisRateLimitGuard)
  @RateLimit({
    keyPrefix: 'apply-promocode',
    limitConfigKey: 'applyPromocodeRateLimitLimit',
    ttlConfigKey: 'applyPromocodeRateLimitTtlSeconds',
  })
  async applyPromocode(
    @Param('id') orderId: string,
    @CurrentUser() user: JwtAccessPayload,
    @Body() dto: ApplyPromocodeDto,
  ): Promise<OrderResponseDto> {
    return OrdersMapper.toResponse(
      await this.ordersService.applyPromocode(orderId, user.sub, dto),
    );
  }
}
