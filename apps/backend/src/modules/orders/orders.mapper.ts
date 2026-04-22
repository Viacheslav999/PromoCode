import { OrderResponseDto } from './dto/order-response.dto';
import { OrderDocument } from './schemas/order.schema';

export class OrdersMapper {
  static toResponse(order: OrderDocument): OrderResponseDto {
    return {
      id: order.id,
      userId: order.userId.toString(),
      amount: order.amount,
      promocodeId: order.promocodeId ? order.promocodeId.toString() : null,
      promocodeCode: order.promocodeCode ?? null,
      discountAmount: order.discountAmount,
      finalAmount: order.finalAmount,
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
    };
  }
}
