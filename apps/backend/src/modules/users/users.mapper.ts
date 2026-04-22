import { UserDocument } from './schemas/user.schema';
import { UserResponseDto } from './dto/user-response.dto';

export class UsersMapper {
  static toResponse(user: UserDocument): UserResponseDto {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      isActive: user.isActive,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }
}
