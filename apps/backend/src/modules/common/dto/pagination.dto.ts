import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import type { SortOrder } from '@promocode-manager/shared';

export class PaginationQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 10;

  @IsString()
  sortBy = 'createdAt';

  @IsIn(['asc', 'desc'])
  sortOrder: SortOrder = 'desc';

  @IsDateString()
  dateFrom!: string;

  @IsDateString()
  dateTo!: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (!value) {
      return {};
    }
    if (typeof value === 'string') {
      return JSON.parse(value) as Record<string, unknown>;
    }
    return value as Record<string, unknown>;
  })
  filters?: Record<string, unknown>;
}
