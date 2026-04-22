import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreatePromocodeDto } from './dto/create-promocode.dto';
import { PromocodeResponseDto } from './dto/promocode-response.dto';
import { UpdatePromocodeDto } from './dto/update-promocode.dto';
import { PromocodesMapper } from './promocodes.mapper';
import { PromocodesService } from './promocodes.service';

@ApiTags('Promocodes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('promocodes')
export class PromocodesController {
  constructor(private readonly promocodesService: PromocodesService) {}

  @Post()
  async create(@Body() dto: CreatePromocodeDto): Promise<PromocodeResponseDto> {
    return PromocodesMapper.toResponse(await this.promocodesService.create(dto));
  }

  @Get(':id')
  async getById(@Param('id') id: string): Promise<PromocodeResponseDto> {
    return PromocodesMapper.toResponse(await this.promocodesService.findById(id));
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdatePromocodeDto,
  ): Promise<PromocodeResponseDto> {
    return PromocodesMapper.toResponse(await this.promocodesService.update(id, dto));
  }

  @Patch(':id/deactivate')
  async deactivate(@Param('id') id: string): Promise<PromocodeResponseDto> {
    return PromocodesMapper.toResponse(await this.promocodesService.deactivate(id));
  }
}
