import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { AppConfigService } from '../config/app-config.service';
import { RedisService } from '../database/services/redis.service';
import { PromocodesService } from '../promocodes/promocodes.service';
import { ClickhouseSyncService } from '../sync/sync.service';
import { UsersService } from '../users/users.service';
import { toClickhouseDateTime64, toUnixVersion } from '../common/utils/date.util';
import { ApplyPromocodeDto } from './dto/apply-promocode.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { Order, OrderDocument } from './schemas/order.schema';
import { PromoUsage, PromoUsageDocument } from './schemas/promo-usage.schema';

@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<Order>,
    @InjectModel(PromoUsage.name) private readonly promoUsageModel: Model<PromoUsage>,
    private readonly usersService: UsersService,
    private readonly promocodesService: PromocodesService,
    private readonly syncService: ClickhouseSyncService,
    private readonly redisService: RedisService,
    private readonly config: AppConfigService,
  ) {}

  async create(userId: string, dto: CreateOrderDto): Promise<OrderDocument> {
    const user = await this.usersService.findById(userId);
    const order = await this.orderModel.create({
      userId: new Types.ObjectId(user.id),
      amount: dto.amount,
      promocodeId: null,
      promocodeCode: null,
      discountAmount: 0,
      finalAmount: dto.amount,
    });

    await this.syncOrder(order, user.email, user.name);
    await this.redisService.delByPattern('analytics:*');
    return order;
  }

  async getMyOrders(userId: string): Promise<OrderDocument[]> {
    return this.orderModel.find({ userId: new Types.ObjectId(userId) }).sort({ createdAt: -1 }).exec();
  }

  async applyPromocode(
    orderId: string,
    userId: string,
    dto: ApplyPromocodeDto,
  ): Promise<OrderDocument> {
    const normalizedCode = dto.promocodeCode.toUpperCase();
    const lockValue = uuidv4();
    const lockKey = `lock:apply-promocode:${orderId}:${normalizedCode}:${userId}`;
    const acquired = await this.redisService.acquireLock(
      lockKey,
      lockValue,
      this.config.applyPromocodeLockTtlMs,
    );

    if (!acquired) {
      throw new ConflictException('Promocode application is already in progress');
    }

    try {
      const order = await this.orderModel.findById(orderId).exec();
      if (!order) {
        throw new NotFoundException('Order not found');
      }

      if (order.userId.toString() !== userId) {
        throw new ForbiddenException('Order does not belong to current user');
      }

      if (order.promocodeId || order.promocodeCode) {
        throw new ConflictException('Order already has a promocode applied');
      }

      const promocode = await this.promocodesService.findByCode(normalizedCode);
      if (!promocode) {
        throw new NotFoundException('Promocode not found');
      }

      if (!promocode.isActive) {
        throw new ConflictException('Promocode is inactive');
      }

      const now = new Date();
      if (promocode.validFrom && promocode.validFrom > now) {
        throw new ConflictException('Promocode is not active yet');
      }
      if (promocode.validTo && promocode.validTo < now) {
        throw new ConflictException('Promocode is expired');
      }

      const [totalUsageCount, perUserUsageCount] = await Promise.all([
        this.promoUsageModel.countDocuments({ promocodeId: promocode._id }).exec(),
        this.promoUsageModel
          .countDocuments({ promocodeId: promocode._id, userId: new Types.ObjectId(userId) })
          .exec(),
      ]);

      if (totalUsageCount >= promocode.totalUsageLimit) {
        throw new ConflictException('Promocode total usage limit exceeded');
      }

      if (perUserUsageCount >= promocode.perUserUsageLimit) {
        throw new ConflictException('Promocode per-user usage limit exceeded');
      }

      const user = await this.usersService.findById(userId);
      const discountAmount = Number(
        ((order.amount * promocode.discountPercent) / 100).toFixed(2),
      );

      order.promocodeId = promocode._id as Types.ObjectId;
      order.promocodeCode = promocode.code;
      order.discountAmount = discountAmount;
      order.finalAmount = Number((order.amount - discountAmount).toFixed(2));
      await order.save();

      const usage = await this.promoUsageModel.create({
        promocodeId: promocode._id as Types.ObjectId,
        promocodeCode: promocode.code,
        userId: new Types.ObjectId(user.id),
        userEmail: user.email,
        userName: user.name,
        orderId: order._id as Types.ObjectId,
        orderAmount: order.amount,
        discountAmount,
        usedAt: new Date(),
      });

      await Promise.all([
        this.syncOrder(order, user.email, user.name),
        this.syncPromoUsage(usage),
        this.redisService.delByPattern('analytics:*'),
      ]);

      return order;
    } finally {
      await this.redisService.releaseLock(lockKey, lockValue);
    }
  }

  private async syncOrder(
    order: OrderDocument,
    userEmail: string,
    userName: string,
  ): Promise<void> {
    await this.syncService.sync({
      description: `order:${order.id}`,
      query: `
        INSERT INTO orders
        (order_id, user_id, user_email, user_name, amount, promocode_id, promocode_code, discount_amount, final_amount, created_at, updated_at, version)
        VALUES
        ({orderId:String}, {userId:String}, {userEmail:String}, {userName:String}, {amount:Decimal(12, 2)}, {promocodeId:Nullable(String)}, {promocodeCode:Nullable(String)}, {discountAmount:Decimal(12, 2)}, {finalAmount:Decimal(12, 2)}, {createdAt:DateTime64(3)}, {updatedAt:DateTime64(3)}, {version:UInt64})
      `,
      params: {
        orderId: order.id,
        userId: order.userId.toString(),
        userEmail,
        userName,
        amount: order.amount.toFixed(2),
        promocodeId: order.promocodeId ? order.promocodeId.toString() : null,
        promocodeCode: order.promocodeCode,
        discountAmount: order.discountAmount.toFixed(2),
        finalAmount: order.finalAmount.toFixed(2),
        createdAt: toClickhouseDateTime64(order.createdAt),
        updatedAt: toClickhouseDateTime64(order.updatedAt),
        version: toUnixVersion(order.updatedAt),
      },
    });
  }

  private async syncPromoUsage(usage: PromoUsageDocument): Promise<void> {
    await this.syncService.sync({
      description: `promo_usage:${usage.id}`,
      query: `
        INSERT INTO promo_usages
        (usage_id, promocode_id, promocode_code, user_id, user_email, user_name, order_id, order_amount, discount_amount, used_at, version)
        VALUES
        ({usageId:String}, {promocodeId:String}, {promocodeCode:String}, {userId:String}, {userEmail:String}, {userName:String}, {orderId:String}, {orderAmount:Decimal(12, 2)}, {discountAmount:Decimal(12, 2)}, {usedAt:DateTime64(3)}, {version:UInt64})
      `,
      params: {
        usageId: usage.id,
        promocodeId: usage.promocodeId.toString(),
        promocodeCode: usage.promocodeCode,
        userId: usage.userId.toString(),
        userEmail: usage.userEmail,
        userName: usage.userName,
        orderId: usage.orderId.toString(),
        orderAmount: usage.orderAmount.toFixed(2),
        discountAmount: usage.discountAmount.toFixed(2),
        usedAt: toClickhouseDateTime64(usage.usedAt),
        version: toUnixVersion(usage.usedAt),
      },
    });
  }
}
