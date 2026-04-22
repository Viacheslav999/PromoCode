import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthTokensResponse } from '@promocode-manager/shared';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RateLimit } from '../common/decorators/rate-limit.decorator';
import { RedisRateLimitGuard } from '../common/guards/redis-rate-limit.guard';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtRefreshGuard } from './guards/jwt-refresh.guard';
import type { JwtRefreshPayload } from './types/jwt-payload.type';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto): Promise<AuthTokensResponse> {
    return this.authService.register(dto);
  }

  @UseGuards(RedisRateLimitGuard)
  @RateLimit({
    keyPrefix: 'login',
    limitConfigKey: 'loginRateLimitLimit',
    ttlConfigKey: 'loginRateLimitTtlSeconds',
  })
  @Post('login')
  async login(@Body() dto: LoginDto): Promise<AuthTokensResponse> {
    return this.authService.login(dto);
  }

  @UseGuards(JwtRefreshGuard)
  @Post('refresh')
  async refresh(
    @Body() dto: RefreshDto,
    @CurrentUser() payload: JwtRefreshPayload,
  ): Promise<AuthTokensResponse> {
    return this.authService.refresh(dto, payload);
  }

  @ApiBearerAuth()
  @UseGuards(JwtRefreshGuard)
  @Post('logout')
  async logout(
    @Body() _dto: RefreshDto,
    @CurrentUser() payload: JwtRefreshPayload,
  ): Promise<{ success: true }> {
    await this.authService.logout(payload);
    return { success: true };
  }
}
