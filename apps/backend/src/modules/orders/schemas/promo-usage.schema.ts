import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type PromoUsageDocument = HydratedDocument<PromoUsage>;

@Schema({ collection: 'promo_usages', timestamps: false })
export class PromoUsage {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Promocode' })
  promocodeId!: Types.ObjectId;

  @Prop({ required: true })
  promocodeCode!: string;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  userEmail!: string;

  @Prop({ required: true })
  userName!: string;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Order' })
  orderId!: Types.ObjectId;

  @Prop({ required: true })
  orderAmount!: number;

  @Prop({ required: true })
  discountAmount!: number;

  @Prop({ required: true })
  usedAt!: Date;
}

export const PromoUsageSchema = SchemaFactory.createForClass(PromoUsage);
