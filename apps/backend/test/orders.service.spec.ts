import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { OrdersService } from '../src/modules/orders/orders.service';
import type { OrderDocument } from '../src/modules/orders/schemas/order.schema';
import type { PromoUsageDocument } from '../src/modules/orders/schemas/promo-usage.schema';

function createOrderDocument(overrides: Partial<OrderDocument> = {}): OrderDocument {
  const userId = new Types.ObjectId();
  const orderId = new Types.ObjectId();
  const now = new Date();

  return {
    id: orderId.toString(),
    _id: orderId,
    userId,
    amount: 100,
    promocodeId: null,
    promocodeCode: null,
    discountAmount: 0,
    finalAmount: 100,
    createdAt: now,
    updatedAt: now,
    save: jest.fn().mockImplementation(async function save(this: OrderDocument) {
      this.updatedAt = new Date();
      return this;
    }),
    ...overrides,
  } as unknown as OrderDocument;
}

describe('OrdersService', () => {
  const userId = new Types.ObjectId().toString();
  const promocodeId = new Types.ObjectId();
  const usageId = new Types.ObjectId();
  const now = new Date('2026-04-22T10:00:00.000Z');

  let service: OrdersService;
  let orderModel: {
    create: jest.Mock;
    find: jest.Mock;
    findById: jest.Mock;
  };
  let promoUsageModel: {
    create: jest.Mock;
    countDocuments: jest.Mock;
  };
  let usersService: {
    findById: jest.Mock;
  };
  let promocodesService: {
    findByCode: jest.Mock;
  };
  let syncService: {
    sync: jest.Mock;
  };
  let redisService: {
    acquireLock: jest.Mock;
    releaseLock: jest.Mock;
    delByPattern: jest.Mock;
  };

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(now);

    orderModel = {
      create: jest.fn(),
      find: jest.fn(),
      findById: jest.fn(),
    };
    promoUsageModel = {
      create: jest.fn(),
      countDocuments: jest.fn(),
    };
    usersService = {
      findById: jest.fn().mockResolvedValue({
        id: userId,
        email: 'user@example.com',
        name: 'Test User',
      }),
    };
    promocodesService = {
      findByCode: jest.fn(),
    };
    syncService = {
      sync: jest.fn().mockResolvedValue(undefined),
    };
    redisService = {
      acquireLock: jest.fn().mockResolvedValue(true),
      releaseLock: jest.fn().mockResolvedValue(undefined),
      delByPattern: jest.fn().mockResolvedValue(undefined),
    };

    service = new OrdersService(
      orderModel as never,
      promoUsageModel as never,
      usersService as never,
      promocodesService as never,
      syncService as never,
      redisService as never,
      {
        applyPromocodeLockTtlMs: 5000,
      } as never,
    );
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('rejects inactive promocode', async () => {
    const order = createOrderDocument({ userId: new Types.ObjectId(userId) });
    orderModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(order) });
    promocodesService.findByCode.mockResolvedValue({
      _id: promocodeId,
      code: 'SPRING',
      isActive: false,
    });

    await expect(
      service.applyPromocode(order.id, userId, { promocodeCode: 'SPRING' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects expired promocode', async () => {
    const order = createOrderDocument({ userId: new Types.ObjectId(userId) });
    orderModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(order) });
    promocodesService.findByCode.mockResolvedValue({
      _id: promocodeId,
      code: 'SPRING',
      isActive: true,
      validFrom: null,
      validTo: new Date('2026-04-21T00:00:00.000Z'),
    });

    await expect(
      service.applyPromocode(order.id, userId, { promocodeCode: 'SPRING' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects total usage limit exceeded', async () => {
    const order = createOrderDocument({ userId: new Types.ObjectId(userId) });
    orderModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(order) });
    promocodesService.findByCode.mockResolvedValue({
      _id: promocodeId,
      code: 'SPRING',
      isActive: true,
      validFrom: null,
      validTo: null,
      totalUsageLimit: 1,
      perUserUsageLimit: 3,
    });
    promoUsageModel.countDocuments
      .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(1) })
      .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(0) });

    await expect(
      service.applyPromocode(order.id, userId, { promocodeCode: 'SPRING' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects per-user usage limit exceeded', async () => {
    const order = createOrderDocument({ userId: new Types.ObjectId(userId) });
    orderModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(order) });
    promocodesService.findByCode.mockResolvedValue({
      _id: promocodeId,
      code: 'SPRING',
      isActive: true,
      validFrom: null,
      validTo: null,
      totalUsageLimit: 10,
      perUserUsageLimit: 1,
    });
    promoUsageModel.countDocuments
      .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(0) })
      .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(1) });

    await expect(
      service.applyPromocode(order.id, userId, { promocodeCode: 'SPRING' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects order that already has promocode', async () => {
    const order = createOrderDocument({
      userId: new Types.ObjectId(userId),
      promocodeCode: 'OLD',
      promocodeId,
    });
    orderModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(order) });

    await expect(
      service.applyPromocode(order.id, userId, { promocodeCode: 'SPRING' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects when lock is not acquired', async () => {
    redisService.acquireLock.mockResolvedValue(false);

    await expect(
      service.applyPromocode(new Types.ObjectId().toString(), userId, { promocodeCode: 'SPRING' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('applies promocode successfully', async () => {
    const order = createOrderDocument({ userId: new Types.ObjectId(userId) });
    orderModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(order) });
    promocodesService.findByCode.mockResolvedValue({
      _id: promocodeId,
      code: 'SPRING',
      isActive: true,
      validFrom: null,
      validTo: null,
      totalUsageLimit: 10,
      perUserUsageLimit: 3,
      discountPercent: 20,
    });
    promoUsageModel.countDocuments
      .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(0) })
      .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(0) });
    promoUsageModel.create.mockResolvedValue({
      id: usageId.toString(),
      promocodeId,
      promocodeCode: 'SPRING',
      userId: new Types.ObjectId(userId),
      userEmail: 'user@example.com',
      userName: 'Test User',
      orderId: order._id,
      orderAmount: 100,
      discountAmount: 20,
      usedAt: now,
    } as PromoUsageDocument);

    const result = await service.applyPromocode(order.id, userId, {
      promocodeCode: 'SPRING',
    });

    expect(result.promocodeCode).toBe('SPRING');
    expect(result.discountAmount).toBe(20);
    expect(result.finalAmount).toBe(80);
    expect(syncService.sync).toHaveBeenCalledTimes(2);
    expect(redisService.delByPattern).toHaveBeenCalledWith('analytics:*');
    expect(redisService.releaseLock).toHaveBeenCalled();
  });

  it('rejects missing order', async () => {
    orderModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });

    await expect(
      service.applyPromocode(new Types.ObjectId().toString(), userId, { promocodeCode: 'SPRING' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects чужой order', async () => {
    const order = createOrderDocument();
    orderModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(order) });

    await expect(
      service.applyPromocode(order.id, userId, { promocodeCode: 'SPRING' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
