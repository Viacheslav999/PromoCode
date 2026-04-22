import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

export class ApplyPromocodeDto {
  @ApiProperty()
  @IsString()
  @Matches(/^[A-Z0-9_-]+$/)
  promocodeCode!: string;
}
