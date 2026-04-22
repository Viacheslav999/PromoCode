import { ApiProperty } from '@nestjs/swagger';
import type { OrderDto } from '@promocode-manager/shared';

export class OrderResponseDto implements OrderDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  userId!: string;

  @ApiProperty()
  amount!: number;

  @ApiProperty({ nullable: true })
  promocodeId!: string | null;

  @ApiProperty({ nullable: true })
  promocodeCode!: string | null;

  @ApiProperty()
  discountAmount!: number;

  @ApiProperty()
  finalAmount!: number;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;
}
