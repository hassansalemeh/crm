import { Schema, model, type HydratedDocument } from 'mongoose';

export interface IEmployee {
  name: string;
  position: string;
  monthlySalaryCents: number;
  isActive: boolean;
}

export type EmployeeDocument = HydratedDocument<IEmployee>;

const employeeSchema = new Schema<IEmployee>(
  {
    name: { type: String, required: true, trim: true },
    position: { type: String, required: true, trim: true },
    monthlySalaryCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
    isActive: { type: Boolean, default: true, required: true },
  },
  { timestamps: true },
);

export const Employee = model<IEmployee>('Employee', employeeSchema);
