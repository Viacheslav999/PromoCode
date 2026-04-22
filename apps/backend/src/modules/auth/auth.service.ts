import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { v4 as uuidv4 } from 'uuid';
import type { AuthTokensResponse } from '@promocode-manager/shared';
import { AppConfigService } from '../config/app-config.service';
import { RedisService } from '../database/services/redis.service';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import type { JwtAccessPayload, JwtRefreshPayload } from './types/jwt-payload.type';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly redisService: RedisService,
    private readonly config: AppConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthTokensResponse> {
    const existing = await this.usersService.findByEmailWithPassword(dto.email);
    if (existing) {
      throw new ConflictException('User with this email already exists');
    }

    const user = await this.usersService.create(dto);
    return this.issueTokens(user.id, user.email);
  }

  async login(dto: LoginDto): Promise<AuthTokensResponse> {
    const user = await this.usersService.findByEmailWithPassword(dto.email);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordHash = user.passwordHash;
    if (!passwordHash || !(await argon2.verify(passwordHash, dto.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.issueTokens(user.id, user.email);
  }

  async refresh(dto: RefreshDto, payload: JwtRefreshPayload): Promise<AuthTokensResponse> {
    const key = this.getRefreshTokenKey(payload.sub, payload.tokenId);
    const stored = await this.redisService.get(key);
    if (stored !== dto.refreshToken) {
      throw new UnauthorizedException('Refresh token is no longer valid');
    }

    await this.redisService.del(key);
    return this.issueTokens(payload.sub, payload.email);
  }

  async logout(payload: JwtRefreshPayload): Promise<void> {
    await this.redisService.del(this.getRefreshTokenKey(payload.sub, payload.tokenId));
  }

  private async issueTokens(userId: string, email: string): Promise<AuthTokensResponse> {
    const accessPayload: JwtAccessPayload = {
      sub: userId,
      email,
    };
    const tokenId = uuidv4();
    const refreshPayload: JwtRefreshPayload = {
      ...accessPayload,
      tokenId,
    };

    const accessToken = await this.jwtService.signAsync(accessPayload, {
      secret: this.config.jwtAccessSecret,
      expiresIn: this.config.jwtAccessExpiresIn,
    });
    const refreshToken = await this.jwtService.signAsync(refreshPayload, {
      secret: this.config.jwtRefreshSecret,
      expiresIn: this.config.jwtRefreshExpiresIn,
    });

    await this.redisService.set(
      this.getRefreshTokenKey(userId, tokenId),
      refreshToken,
      7 * 24 * 60 * 60,
    );

    return {
      accessToken,
      refreshToken,
      accessTokenExpiresIn: this.config.jwtAccessExpiresIn,
      refreshTokenExpiresIn: this.config.jwtRefreshExpiresIn,
    };
  }

  private getRefreshTokenKey(userId: string, tokenId: string): string {
    return `auth:refresh:${userId}:${tokenId}`;
  }
}
