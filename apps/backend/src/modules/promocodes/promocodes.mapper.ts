import { PromocodeResponseDto } from './dto/promocode-response.dto';
import { PromocodeDocument } from './schemas/promocode.schema';

export class PromocodesMapper {
  static toResponse(promocode: PromocodeDocument): PromocodeResponseDto {
    return {
      id: promocode.id,
      code: promocode.code,
      discountPercent: promocode.discountPercent,
      totalUsageLimit: promocode.totalUsageLimit,
      perUserUsageLimit: promocode.perUserUsageLimit,
      validFrom: promocode.validFrom ? promocode.validFrom.toISOString() : null,
      validTo: promocode.validTo ? promocode.validTo.toISOString() : null,
      isActive: promocode.isActive,
      createdAt: promocode.createdAt.toISOString(),
      updatedAt: promocode.updatedAt.toISOString(),
    };
  }
}
