import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PromocodeDocument = HydratedDocument<Promocode>;

@Schema({ collection: 'promocodes', timestamps: true })
export class Promocode {
  @Prop({ required: true, unique: true, uppercase: true, trim: true })
  code!: string;

  @Prop({ required: true, min: 1, max: 100 })
  discountPercent!: number;

  @Prop({ required: true, min: 0 })
  totalUsageLimit!: number;

  @Prop({ required: true, min: 0 })
  perUserUsageLimit!: number;

  validFrom?: Date;

  validTo?: Date;

  @Prop({ required: true, default: true })
  isActive!: boolean;

  createdAt!: Date;
  updatedAt!: Date;
}

export const PromocodeSchema = SchemaFactory.createForClass(Promocode);

PromocodeSchema.add({
  validFrom: { type: Date, required: false, default: null },
  validTo: { type: Date, required: false, default: null },
});
