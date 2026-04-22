import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as argon2 from 'argon2';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User, UserDocument } from './schemas/user.schema';
import { ClickhouseSyncService } from '../sync/sync.service';
import { toClickhouseDateTime64, toUnixVersion } from '../common/utils/date.util';
import { RedisService } from '../database/services/redis.service';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly syncService: ClickhouseSyncService,
    private readonly redisService: RedisService,
  ) {}

  async create(dto: CreateUserDto): Promise<UserDocument> {
    const existingUser = await this.userModel.findOne({ email: dto.email.toLowerCase() }).exec();
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const user = await this.userModel.create({
      email: dto.email.toLowerCase(),
      name: dto.name,
      phone: dto.phone,
      passwordHash: await argon2.hash(dto.password),
      isActive: true,
    });

    await this.syncUser(user);
    await this.redisService.delByPattern('analytics:*');

    return user;
  }

  async findById(id: string): Promise<UserDocument> {
    const user = await this.userModel.findById(id).exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ email: email.toLowerCase() })
      .select('+passwordHash')
      .exec();
  }

  async update(id: string, dto: UpdateUserDto): Promise<UserDocument> {
    const user = await this.findById(id);

    if (dto.email && dto.email.toLowerCase() !== user.email) {
      const existingUser = await this.userModel.findOne({ email: dto.email.toLowerCase() }).exec();
      if (existingUser) {
        throw new ConflictException('User with this email already exists');
      }
      user.email = dto.email.toLowerCase();
    }

    if (dto.name) {
      user.name = dto.name;
    }
    if (dto.phone) {
      user.phone = dto.phone;
    }
    if (dto.password) {
      user.passwordHash = await argon2.hash(dto.password);
    }

    await user.save();
    await this.syncUser(user);
    await this.redisService.delByPattern('analytics:*');
    return user;
  }

  async deactivate(id: string): Promise<UserDocument> {
    const user = await this.findById(id);
    user.isActive = false;
    await user.save();
    await this.syncUser(user);
    await this.redisService.delByPattern('analytics:*');
    return user;
  }

  private async syncUser(user: UserDocument): Promise<void> {
    await this.syncService.sync({
      description: `user:${user.id}`,
      query: `
        INSERT INTO users
        (user_id, email, name, phone, is_active, created_at, updated_at, version)
        VALUES
        ({userId:String}, {email:String}, {name:String}, {phone:String}, {isActive:UInt8}, {createdAt:DateTime64(3)}, {updatedAt:DateTime64(3)}, {version:UInt64})
      `,
      params: {
        userId: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        isActive: user.isActive ? 1 : 0,
        createdAt: toClickhouseDateTime64(user.createdAt),
        updatedAt: toClickhouseDateTime64(user.updatedAt),
        version: toUnixVersion(user.updatedAt),
      },
    });
  }
}
