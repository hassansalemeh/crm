import { Schema, model, Types, type HydratedDocument } from 'mongoose';

export const CASH_TRANSACTION_TYPES = ['INFLOW', 'OUTFLOW'] as const;
export type CashTransactionType = (typeof CASH_TRANSACTION_TYPES)[number];

export const CASH_TRANSACTION_CATEGORIES = [
  'CLIENT_PAYMENT',
  'EXPENSE_PAYMENT',
  'OWNER_DISTRIBUTION',
  'OTHER',
] as const;
export type CashTransactionCategory = (typeof CASH_TRANSACTION_CATEGORIES)[number];

export interface ICashTransaction {
  type: CashTransactionType;
  category: CashTransactionCategory;
  amountCents: number;
  date: Date;
  description: string;
  paymentId?: Types.ObjectId;
  expenseId?: Types.ObjectId;
  projectId?: Types.ObjectId;
}

export type CashTransactionDocument = HydratedDocument<ICashTransaction>;

const cashTransactionSchema = new Schema<ICashTransaction>(
  {
    type: { type: String, enum: CASH_TRANSACTION_TYPES, required: true },
    category: { type: String, enum: CASH_TRANSACTION_CATEGORIES, required: true },
    amountCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
    date: { type: Date, required: true },
    description: { type: String, required: true, trim: true },
    paymentId: { type: Schema.Types.ObjectId, ref: 'Payment' },
    expenseId: { type: Schema.Types.ObjectId, ref: 'Expense' },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project' },
  },
  { timestamps: true },
);

cashTransactionSchema.index(
  { paymentId: 1 },
  { unique: true, partialFilterExpression: { paymentId: { $exists: true } } },
);
cashTransactionSchema.index({ date: -1, createdAt: -1 });

export const CashTransaction = model<ICashTransaction>('CashTransaction', cashTransactionSchema);
