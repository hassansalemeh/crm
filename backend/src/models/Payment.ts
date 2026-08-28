import { Schema, model, Types, type HydratedDocument } from 'mongoose';

export const PAYMENT_STATUSES = ['EXPECTED', 'RECEIVED', 'OVERDUE', 'CANCELLED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export interface IPayment {
  project: Types.ObjectId;
  invoiceId?: Types.ObjectId;
  name: string;
  amountCents: number;
  dueDate: Date;
  receivedDate?: Date;
  status: PaymentStatus;
  receivedBeforeOpeningBalanceDate: boolean;
}

export type PaymentDocument = HydratedDocument<IPayment>;

const paymentSchema = new Schema<IPayment>(
  {
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    invoiceId: { type: Schema.Types.ObjectId, ref: 'Invoice' },
    name: { type: String, required: true, trim: true },
    amountCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
    dueDate: { type: Date, required: true },
    receivedDate: Date,
    status: { type: String, enum: PAYMENT_STATUSES, required: true, default: 'EXPECTED' },
    receivedBeforeOpeningBalanceDate: { type: Boolean, default: false, required: true },
  },
  { timestamps: true },
);

export const Payment = model<IPayment>('Payment', paymentSchema);
