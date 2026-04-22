import { ApiProperty } from '@nestjs/swagger';
import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class CreatePromocodeDto {
  @ApiProperty()
  @IsString()
  @Matches(/^[A-Z0-9_-]+$/)
  code!: string;

  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(100)
  discountPercent!: number;

  @ApiProperty()
  @IsInt()
  @Min(0)
  totalUsageLimit!: number;

  @ApiProperty()
  @IsInt()
  @Min(0)
  perUserUsageLimit!: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  validFrom?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  validTo?: string;
}
