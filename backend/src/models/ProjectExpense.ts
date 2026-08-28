import { Schema, model, Types, type HydratedDocument } from 'mongoose';

export const PROJECT_EXPENSE_CATEGORIES = [
  'EXTERNAL_RENDERING',
  'PRINTING',
  'TRANSPORT',
  'CONSULTANT',
  'MATERIALS',
  'OTHER',
] as const;

export type ProjectExpenseCategory = (typeof PROJECT_EXPENSE_CATEGORIES)[number];

export interface IProjectExpense {
  project: Types.ObjectId;
  name: string;
  category: ProjectExpenseCategory;
  amountCents: number;
  date: Date;
  description?: string;
}

export type ProjectExpenseDocument = HydratedDocument<IProjectExpense>;

const projectExpenseSchema = new Schema<IProjectExpense>(
  {
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, enum: PROJECT_EXPENSE_CATEGORIES, required: true },
    amountCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
    date: { type: Date, required: true },
    description: { type: String, trim: true },
  },
  { timestamps: true },
);

projectExpenseSchema.index({ project: 1, date: -1 });

export const ProjectExpense = model<IProjectExpense>('ProjectExpense', projectExpenseSchema);
