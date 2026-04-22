import type { PromocodeDto } from '@promocode-manager/shared';
import { ApiProperty } from '@nestjs/swagger';

export class PromocodeResponseDto implements PromocodeDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  code!: string;

  @ApiProperty()
  discountPercent!: number;

  @ApiProperty()
  totalUsageLimit!: number;

  @ApiProperty()
  perUserUsageLimit!: number;

  @ApiProperty({ nullable: true })
  validFrom!: string | null;

  @ApiProperty({ nullable: true })
  validTo!: string | null;

  @ApiProperty()
  isActive!: boolean;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;
}
