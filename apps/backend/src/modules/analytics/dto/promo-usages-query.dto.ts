import { IsEmail, IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';

export class PromoUsagesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  promocodeCode?: string;

  @IsOptional()
  @IsEmail()
  userEmail?: string;

  @IsOptional()
  @IsString()
  userName?: string;
}
