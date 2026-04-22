import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type OrderDocument = HydratedDocument<Order>;

@Schema({ collection: 'orders', timestamps: true })
export class Order {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  userId!: Types.ObjectId;

  @Prop({ required: true, min: 0.01 })
  amount!: number;

  @Prop({ type: Types.ObjectId, ref: 'Promocode', required: false, default: null })
  promocodeId?: Types.ObjectId;

  @Prop({ type: String, required: false, default: null })
  promocodeCode?: string;

  @Prop({ required: true, default: 0 })
  discountAmount!: number;

  @Prop({ required: true })
  finalAmount!: number;

  createdAt!: Date;
  updatedAt!: Date;
}

export const OrderSchema = SchemaFactory.createForClass(Order);
