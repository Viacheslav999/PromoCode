import { INestApplication, Injectable, ValidationPipe } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import * as argon2 from 'argon2';
import { Reflector } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Types } from 'mongoose';
import { AuthController } from '../src/modules/auth/auth.controller';
import { AuthService } from '../src/modules/auth/auth.service';
import type {
  JwtAccessPayload,
  JwtRefreshPayload,
} from '../src/modules/auth/types/jwt-payload.type';
import { HttpExceptionFilter } from '../src/modules/common/filters/http-exception.filter';
import { RedisRateLimitGuard } from '../src/modules/common/guards/redis-rate-limit.guard';
import { AppConfigService } from '../src/modules/config/app-config.service';
import { RedisService } from '../src/modules/database/services/redis.service';
import { OrdersController } from '../src/modules/orders/orders.controller';
import { OrdersService } from '../src/modules/orders/orders.service';
import { Order } from '../src/modules/orders/schemas/order.schema';
import { PromoUsage } from '../src/modules/orders/schemas/promo-usage.schema';
import { PromocodesService } from '../src/modules/promocodes/promocodes.service';
import { UsersService } from '../src/modules/users/users.service';
import { AnalyticsController } from '../src/modules/analytics/analytics.controller';
import { AnalyticsService } from '../src/modules/analytics/analytics.service';
import { HealthController } from '../src/modules/health/health.controller';
import { HealthService } from '../src/modules/health/health.service';
import { ClickhouseSyncService } from '../src/modules/sync/sync.service';

type StoredUser = {
  id: string;
  email: string;
  name: string;
  phone: string;
  passwordHash: string;
  isActive: boolean;
};

type StoredPromocode = {
  _id: Types.ObjectId;
  id: string;
  code: string;
  discountPercent: number;
  totalUsageLimit: number;
  perUserUsageLimit: number;
  validFrom: Date | null;
  validTo: Date | null;
  isActive: boolean;
};

type StoredOrder = {
  _id: Types.ObjectId;
  id: string;
  userId: Types.ObjectId;
  amount: number;
  promocodeId: Types.ObjectId | null;
  promocodeCode: string | null;
  discountAmount: number;
  finalAmount: number;
  createdAt: Date;
  updatedAt: Date;
  save: () => Promise<StoredOrder>;
};

type StoredUsage = {
  _id: Types.ObjectId;
  id: string;
  promocodeId: Types.ObjectId;
  promocodeCode: string;
  userId: Types.ObjectId;
  userEmail: string;
  userName: string;
  orderId: Types.ObjectId;
  orderAmount: number;
  discountAmount: number;
  usedAt: Date;
};

class AppConfigServiceStub {
  port = 3000;
  mongodbUri = 'mongodb://local/test';
  clickhouseUrl = 'http://localhost:8123';
  clickhouseDatabase = 'promocode_manager';
  clickhouseUser = 'default';
  clickhousePassword = 'clickhouse';
  redisUrl = 'redis://localhost:6379';
  jwtAccessSecret = 'test-access-secret';
  jwtRefreshSecret = 'test-refresh-secret';
  jwtAccessExpiresIn = '15m';
  jwtRefreshExpiresIn = '7d';
  corsOrigin = 'http://localhost:5173';
  analyticsCacheTtlSeconds = 60;
  syncRetryAttempts = 3;
  syncRetryBaseDelayMs = 250;
  applyPromocodeLockTtlMs = 5000;
  rateLimitTtlMs = 60000;
  rateLimitLimit = 20;
  loginRateLimitTtlSeconds = 60;
  loginRateLimitLimit = 3;
  applyPromocodeRateLimitTtlSeconds = 60;
  applyPromocodeRateLimitLimit = 2;
}

class FakeRedisService {
  private readonly kv = new Map<string, string>();
  private readonly counters = new Map<string, { count: number; expiresAt: number }>();

  async get(key: string): Promise<string | null> {
    return this.kv.get(key) ?? null;
  }

  async set(key: string, value: string): Promise<void> {
    this.kv.set(key, value);
  }

  async del(key: string): Promise<void> {
    this.kv.delete(key);
  }

  async delByPattern(pattern: string): Promise<void> {
    const prefix = pattern.replace('*', '');
    Array.from(this.kv.keys())
      .filter((key) => key.startsWith(prefix))
      .forEach((key) => this.kv.delete(key));
  }

  async acquireLock(key: string, value: string): Promise<boolean> {
    if (this.kv.has(key)) {
      return false;
    }
    this.kv.set(key, value);
    return true;
  }

  async releaseLock(key: string, value: string): Promise<void> {
    if (this.kv.get(key) === value) {
      this.kv.delete(key);
    }
  }

  async consumeRateLimit(
    key: string,
    ttlSeconds: number,
  ): Promise<{ current: number; ttlSeconds: number }> {
    const now = Date.now();
    const current = this.counters.get(key);
    if (!current || current.expiresAt <= now) {
      this.counters.set(key, {
        count: 1,
        expiresAt: now + ttlSeconds * 1000,
      });
      return { current: 1, ttlSeconds };
    }

    current.count += 1;
    return {
      current: current.count,
      ttlSeconds: Math.max(Math.ceil((current.expiresAt - now) / 1000), 0),
    };
  }

  reset(): void {
    this.kv.clear();
    this.counters.clear();
  }
}

class FakeUsersService {
  private readonly users = new Map<string, StoredUser>();

  async create(dto: {
    email: string;
    name: string;
    phone: string;
    password: string;
  }): Promise<StoredUser & { createdAt: Date; updatedAt: Date }> {
    const id = new Types.ObjectId().toString();
    const now = new Date();
    const user: StoredUser = {
      id,
      email: dto.email.toLowerCase(),
      name: dto.name,
      phone: dto.phone,
      passwordHash: await argon2.hash(dto.password),
      isActive: true,
    };
    this.users.set(id, user);

    return {
      ...user,
      createdAt: now,
      updatedAt: now,
    };
  }

  async findByEmailWithPassword(email: string): Promise<StoredUser | null> {
    return (
      Array.from(this.users.values()).find(
        (user) => user.email === email.toLowerCase(),
      ) ?? null
    );
  }

  async findById(id: string): Promise<StoredUser & { createdAt: Date; updatedAt: Date }> {
    const user = this.users.get(id);
    if (!user) {
      throw new Error('User not found');
    }

    return {
      ...user,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  reset(): void {
    this.users.clear();
  }
}

class FakePromocodesService {
  private readonly promocodes = new Map<string, StoredPromocode>();

  setPromocode(promocode: Omit<StoredPromocode, '_id' | 'id'>): StoredPromocode {
    const id = new Types.ObjectId();
    const stored: StoredPromocode = {
      _id: id,
      id: id.toString(),
      ...promocode,
    };
    this.promocodes.set(stored.code, stored);
    return stored;
  }

  async findByCode(code: string): Promise<StoredPromocode | null> {
    return this.promocodes.get(code.toUpperCase()) ?? null;
  }

  reset(): void {
    this.promocodes.clear();
  }
}

function createOrderModelStore() {
  const orders = new Map<string, StoredOrder>();

  return {
    store: orders,
    model: {
      async create(payload: { userId: Types.ObjectId; amount: number }): Promise<StoredOrder> {
        const id = new Types.ObjectId();
        const now = new Date();
        const order: StoredOrder = {
          _id: id,
          id: id.toString(),
          userId: payload.userId,
          amount: payload.amount,
          promocodeId: null,
          promocodeCode: null,
          discountAmount: 0,
          finalAmount: payload.amount,
          createdAt: now,
          updatedAt: now,
          async save() {
            this.updatedAt = new Date();
            orders.set(this.id, this);
            return this;
          },
        };
        orders.set(order.id, order);
        return order;
      },
      find(query: { userId: Types.ObjectId }) {
        return {
          sort() {
            return {
              exec: async () =>
                Array.from(orders.values()).filter(
                  (order) => order.userId.toString() === query.userId.toString(),
                ),
            };
          },
        };
      },
      findById(id: string) {
        return {
          exec: async () => orders.get(id) ?? null,
        };
      },
    },
  };
}

function createPromoUsageModelStore() {
  const usages: StoredUsage[] = [];

  return {
    store: usages,
    model: {
      async create(payload: Omit<StoredUsage, '_id' | 'id'>): Promise<StoredUsage> {
        const id = new Types.ObjectId();
        const usage: StoredUsage = {
          _id: id,
          id: id.toString(),
          ...payload,
        };
        usages.push(usage);
        return usage;
      },
      countDocuments(query: { promocodeId: Types.ObjectId; userId?: Types.ObjectId }) {
        return {
          exec: async () =>
            usages.filter((usage) => {
              if (usage.promocodeId.toString() !== query.promocodeId.toString()) {
                return false;
              }
              if (query.userId) {
                return usage.userId.toString() === query.userId.toString();
              }
              return true;
            }).length,
        };
      },
    },
  };
}

@Injectable()
class TestJwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: AppConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.jwtAccessSecret,
    });
  }

  validate(payload: JwtAccessPayload): JwtAccessPayload {
    return payload;
  }
}

@Injectable()
class TestJwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(config: AppConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromBodyField('refreshToken'),
      ignoreExpiration: false,
      secretOrKey: config.jwtRefreshSecret,
    });
  }

  validate(payload: JwtRefreshPayload): JwtRefreshPayload {
    return payload;
  }
}

describe('App e2e', () => {
  let app: INestApplication;
  let usersService: FakeUsersService;
  let promocodesService: FakePromocodesService;
  let redisService: FakeRedisService;
  let ordersStore: ReturnType<typeof createOrderModelStore>;
  let promoUsageStore: ReturnType<typeof createPromoUsageModelStore>;

  beforeAll(async () => {
    ordersStore = createOrderModelStore();
    promoUsageStore = createPromoUsageModelStore();

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: 'test-access-secret',
        }),
      ],
      controllers: [
        AuthController,
        OrdersController,
        AnalyticsController,
        HealthController,
      ],
      providers: [
        AuthService,
        OrdersService,
        RedisRateLimitGuard,
        Reflector,
        HttpExceptionFilter,
        TestJwtStrategy,
        TestJwtRefreshStrategy,
        {
          provide: AppConfigService,
          useClass: AppConfigServiceStub,
        },
        {
          provide: RedisService,
          useClass: FakeRedisService,
        },
        {
          provide: UsersService,
          useClass: FakeUsersService,
        },
        {
          provide: PromocodesService,
          useClass: FakePromocodesService,
        },
        {
          provide: ClickhouseSyncService,
          useValue: {
            sync: jest.fn().mockResolvedValue(undefined),
          },
        },
        {
          provide: getModelToken(Order.name),
          useValue: ordersStore.model,
        },
        {
          provide: getModelToken(PromoUsage.name),
          useValue: promoUsageStore.model,
        },
        {
          provide: AnalyticsService,
          useValue: {
            getUsersAnalytics: jest.fn().mockResolvedValue({
              items: [],
              page: 1,
              pageSize: 10,
              total: 0,
            }),
            getPromocodesAnalytics: jest.fn(),
            getPromoUsages: jest.fn(),
          },
        },
        {
          provide: HealthService,
          useValue: {
            getLiveness: jest.fn().mockReturnValue({
              status: 'ok',
              timestamp: new Date().toISOString(),
            }),
            getReadiness: jest.fn().mockResolvedValue({
              status: 'ok',
              timestamp: new Date().toISOString(),
              dependencies: {
                mongodb: { status: 'up' },
                clickhouse: { status: 'up' },
                redis: { status: 'up' },
              },
            }),
          },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
        transformOptions: {
          enableImplicitConversion: true,
        },
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    app.setGlobalPrefix('api');
    await app.init();

    usersService = moduleRef.get(UsersService);
    promocodesService = moduleRef.get(PromocodesService);
    redisService = moduleRef.get(RedisService);
  });

  beforeEach(() => {
    usersService.reset();
    promocodesService.reset();
    redisService.reset();
    ordersStore.store.clear();
    promoUsageStore.store.length = 0;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('supports register -> login -> refresh flow', async () => {
    const registerResponse = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'user@example.com',
        name: 'User',
        phone: '+123456789',
        password: 'password123',
      })
      .expect(201);

    expect(registerResponse.body.accessToken).toEqual(expect.any(String));
    expect(registerResponse.body.refreshToken).toEqual(expect.any(String));

    const loginResponse = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'user@example.com',
        password: 'password123',
      })
      .expect(201);

    const refreshResponse = await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({
        refreshToken: loginResponse.body.refreshToken,
      })
      .expect(201);

    expect(refreshResponse.body.accessToken).toEqual(expect.any(String));
    expect(refreshResponse.body.refreshToken).toEqual(expect.any(String));
  });

  it('creates order and applies promocode successfully', async () => {
    const registerResponse = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'buyer@example.com',
        name: 'Buyer',
        phone: '+123456700',
        password: 'password123',
      });

    const accessToken = registerResponse.body.accessToken as string;
    promocodesService.setPromocode({
      code: 'SPRING',
      discountPercent: 20,
      totalUsageLimit: 10,
      perUserUsageLimit: 2,
      validFrom: null,
      validTo: null,
      isActive: true,
    });

    const orderResponse = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ amount: 100 })
      .expect(201);

    const applyResponse = await request(app.getHttpServer())
      .post(`/api/orders/${orderResponse.body.id}/apply-promocode`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ promocodeCode: 'SPRING' })
      .expect(201);

    expect(applyResponse.body.promocodeCode).toBe('SPRING');
    expect(applyResponse.body.discountAmount).toBe(20);
    expect(applyResponse.body.finalAmount).toBe(80);
  });

  it('rejects expired promocode', async () => {
    const registerResponse = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'expired@example.com',
        name: 'Expired',
        phone: '+123456701',
        password: 'password123',
      });

    const accessToken = registerResponse.body.accessToken as string;
    promocodesService.setPromocode({
      code: 'OLD',
      discountPercent: 10,
      totalUsageLimit: 10,
      perUserUsageLimit: 2,
      validFrom: null,
      validTo: new Date('2020-01-01T00:00:00.000Z'),
      isActive: true,
    });

    const orderResponse = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ amount: 50 });

    await request(app.getHttpServer())
      .post(`/api/orders/${orderResponse.body.id}/apply-promocode`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ promocodeCode: 'OLD' })
      .expect(409);
  });

  it('rejects inactive promocode', async () => {
    const registerResponse = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'inactive@example.com',
        name: 'Inactive',
        phone: '+123456702',
        password: 'password123',
      });

    const accessToken = registerResponse.body.accessToken as string;
    promocodesService.setPromocode({
      code: 'OFF',
      discountPercent: 10,
      totalUsageLimit: 10,
      perUserUsageLimit: 2,
      validFrom: null,
      validTo: null,
      isActive: false,
    });

    const orderResponse = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ amount: 50 });

    await request(app.getHttpServer())
      .post(`/api/orders/${orderResponse.body.id}/apply-promocode`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ promocodeCode: 'OFF' })
      .expect(409);
  });

  it('rejects applying second promocode to same order', async () => {
    const registerResponse = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'repeat@example.com',
        name: 'Repeat',
        phone: '+123456703',
        password: 'password123',
      });

    const accessToken = registerResponse.body.accessToken as string;
    promocodesService.setPromocode({
      code: 'FIRST',
      discountPercent: 10,
      totalUsageLimit: 10,
      perUserUsageLimit: 2,
      validFrom: null,
      validTo: null,
      isActive: true,
    });
    promocodesService.setPromocode({
      code: 'SECOND',
      discountPercent: 15,
      totalUsageLimit: 10,
      perUserUsageLimit: 2,
      validFrom: null,
      validTo: null,
      isActive: true,
    });

    const orderResponse = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ amount: 100 });

    await request(app.getHttpServer())
      .post(`/api/orders/${orderResponse.body.id}/apply-promocode`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ promocodeCode: 'FIRST' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/orders/${orderResponse.body.id}/apply-promocode`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ promocodeCode: 'SECOND' })
      .expect(409);
  });

  it('returns paginated analytics structure', async () => {
    const registerResponse = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'analytics@example.com',
        name: 'Analytics',
        phone: '+123456704',
        password: 'password123',
      });

    const accessToken = registerResponse.body.accessToken as string;
    const response = await request(app.getHttpServer())
      .get('/api/analytics/users')
      .query({
        dateFrom: '2026-01-01T00:00:00.000Z',
        dateTo: '2026-12-31T23:59:59.000Z',
      })
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(response.body).toEqual({
      items: expect.any(Array),
      page: 1,
      pageSize: 10,
      total: expect.any(Number),
    });
  });

  it('hits login rate limit after repeated attempts', async () => {
    for (let index = 0; index < 3; index += 1) {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'missing@example.com',
          password: 'password123',
        })
        .expect(401);
    }

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'missing@example.com',
        password: 'password123',
      })
      .expect(429);
  });

  it('hits apply-promocode rate limit after repeated calls', async () => {
    const registerResponse = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'limited@example.com',
        name: 'Limited',
        phone: '+123456705',
        password: 'password123',
      });

    const accessToken = registerResponse.body.accessToken as string;
    promocodesService.setPromocode({
      code: 'LIMIT',
      discountPercent: 10,
      totalUsageLimit: 10,
      perUserUsageLimit: 10,
      validFrom: null,
      validTo: null,
      isActive: true,
    });

    const orderResponse = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ amount: 100 });

    await request(app.getHttpServer())
      .post(`/api/orders/${orderResponse.body.id}/apply-promocode`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ promocodeCode: 'LIMIT' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/orders/${orderResponse.body.id}/apply-promocode`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ promocodeCode: 'LIMIT' })
      .expect(409);

    await request(app.getHttpServer())
      .post(`/api/orders/${orderResponse.body.id}/apply-promocode`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ promocodeCode: 'LIMIT' })
      .expect(429);
  });
});
