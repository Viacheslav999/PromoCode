import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreatePromocodeDto } from './dto/create-promocode.dto';
import { UpdatePromocodeDto } from './dto/update-promocode.dto';
import { Promocode, PromocodeDocument } from './schemas/promocode.schema';
import { ClickhouseSyncService } from '../sync/sync.service';
import { toClickhouseDateTime64, toUnixVersion } from '../common/utils/date.util';
import { RedisService } from '../database/services/redis.service';

@Injectable()
export class PromocodesService {
  constructor(
    @InjectModel(Promocode.name) private readonly promocodeModel: Model<Promocode>,
    private readonly syncService: ClickhouseSyncService,
    private readonly redisService: RedisService,
  ) {}

  async create(dto: CreatePromocodeDto): Promise<PromocodeDocument> {
    const existing = await this.promocodeModel.findOne({ code: dto.code.toUpperCase() }).exec();
    if (existing) {
      throw new ConflictException('Promocode with this code already exists');
    }

    const promocode = await this.promocodeModel.create({
      code: dto.code.toUpperCase(),
      discountPercent: dto.discountPercent,
      totalUsageLimit: dto.totalUsageLimit,
      perUserUsageLimit: dto.perUserUsageLimit,
      validFrom: dto.validFrom ? new Date(dto.validFrom) : undefined,
      validTo: dto.validTo ? new Date(dto.validTo) : undefined,
      isActive: true,
    });

    await this.syncPromocode(promocode);
    await this.redisService.delByPattern('analytics:*');
    return promocode;
  }

  async findById(id: string): Promise<PromocodeDocument> {
    const promocode = await this.promocodeModel.findById(id).exec();
    if (!promocode) {
      throw new NotFoundException('Promocode not found');
    }
    return promocode;
  }

  async findByCode(code: string): Promise<PromocodeDocument | null> {
    return this.promocodeModel.findOne({ code: code.toUpperCase() }).exec();
  }

  async update(id: string, dto: UpdatePromocodeDto): Promise<PromocodeDocument> {
    const promocode = await this.findById(id);

    if (dto.code && dto.code.toUpperCase() !== promocode.code) {
      const existing = await this.promocodeModel.findOne({ code: dto.code.toUpperCase() }).exec();
      if (existing) {
        throw new ConflictException('Promocode with this code already exists');
      }
      promocode.code = dto.code.toUpperCase();
    }

    if (dto.discountPercent !== undefined) {
      promocode.discountPercent = dto.discountPercent;
    }
    if (dto.totalUsageLimit !== undefined) {
      promocode.totalUsageLimit = dto.totalUsageLimit;
    }
    if (dto.perUserUsageLimit !== undefined) {
      promocode.perUserUsageLimit = dto.perUserUsageLimit;
    }
    if (dto.validFrom !== undefined) {
      promocode.validFrom = dto.validFrom ? new Date(dto.validFrom) : undefined;
    }
    if (dto.validTo !== undefined) {
      promocode.validTo = dto.validTo ? new Date(dto.validTo) : undefined;
    }

    await promocode.save();
    await this.syncPromocode(promocode);
    await this.redisService.delByPattern('analytics:*');
    return promocode;
  }

  async deactivate(id: string): Promise<PromocodeDocument> {
    const promocode = await this.findById(id);
    promocode.isActive = false;
    await promocode.save();
    await this.syncPromocode(promocode);
    await this.redisService.delByPattern('analytics:*');
    return promocode;
  }

  private async syncPromocode(promocode: PromocodeDocument): Promise<void> {
    await this.syncService.sync({
      description: `promocode:${promocode.id}`,
      query: `
        INSERT INTO promocodes
        (promocode_id, code, discount_percent, total_usage_limit, per_user_usage_limit, valid_from, valid_to, is_active, created_at, updated_at, version)
        VALUES
        ({promocodeId:String}, {code:String}, {discountPercent:UInt8}, {totalUsageLimit:UInt32}, {perUserUsageLimit:UInt32}, {validFrom:Nullable(DateTime64(3))}, {validTo:Nullable(DateTime64(3))}, {isActive:UInt8}, {createdAt:DateTime64(3)}, {updatedAt:DateTime64(3)}, {version:UInt64})
      `,
      params: {
        promocodeId: promocode.id,
        code: promocode.code,
        discountPercent: promocode.discountPercent,
        totalUsageLimit: promocode.totalUsageLimit,
        perUserUsageLimit: promocode.perUserUsageLimit,
        validFrom: promocode.validFrom ? toClickhouseDateTime64(promocode.validFrom) : null,
        validTo: promocode.validTo ? toClickhouseDateTime64(promocode.validTo) : null,
        isActive: promocode.isActive ? 1 : 0,
        createdAt: toClickhouseDateTime64(promocode.createdAt),
        updatedAt: toClickhouseDateTime64(promocode.updatedAt),
        version: toUnixVersion(promocode.updatedAt),
      },
    });
  }
}
