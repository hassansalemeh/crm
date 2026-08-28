import { Schema, model, type HydratedDocument } from 'mongoose';

export const EXPENSE_CATEGORIES = [
  'SALARY',
  'RENT',
  'ELECTRICITY',
  'INTERNET',
  'SOFTWARE',
  'TRANSPORTATION',
  'ACCOUNTING',
  'OFFICE',
  'OTHER',
] as const;

export const EXPENSE_TYPES = ['RECURRING', 'ONE_TIME'] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type ExpenseType = (typeof EXPENSE_TYPES)[number];

export interface IExpense {
  name: string;
  category: ExpenseCategory;
  amountCents: number;
  type: ExpenseType;
  date: Date;
  isRecurring: boolean;
  isActive: boolean;
}

export type ExpenseDocument = HydratedDocument<IExpense>;

const expenseSchema = new Schema<IExpense>(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, enum: EXPENSE_CATEGORIES, required: true },
    amountCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
    type: { type: String, enum: EXPENSE_TYPES, required: true },
    date: { type: Date, required: true },
    isRecurring: { type: Boolean, default: false, required: true },
    isActive: { type: Boolean, default: true, required: true },
  },
  { timestamps: true },
);

export const Expense = model<IExpense>('Expense', expenseSchema);
