import { Schema, model, Types, type HydratedDocument } from 'mongoose';

export const PROJECT_STATUSES = [
  'WAITING_PAYMENT',
  'PLANNED',
  'IN_PROGRESS',
  'ON_HOLD',
  'COMPLETED',
  'CANCELLED',
] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export interface IProjectAssignment {
  employee: Types.ObjectId;
  allocationPercentage: number;
}

export interface IProject {
  name: string;
  clientName: string;
  client?: Types.ObjectId;
  description?: string;
  totalFeeCents: number;
  status: ProjectStatus;
  startDate?: Date;
  expectedEndDate?: Date;
  actualEndDate?: Date;
  estimatedDurationWeeks: number;
  estimatedRemainingCostCents: number;
  assignedEmployees: IProjectAssignment[];
  estimateId?: Types.ObjectId;
  invoiceId?: Types.ObjectId;
}

export type ProjectDocument = HydratedDocument<IProject>;

const assignmentSchema = new Schema<IProjectAssignment>(
  {
    employee: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    allocationPercentage: { type: Number, required: true, min: 0, max: 100 },
  },
  { _id: false },
);

const projectSchema = new Schema<IProject>(
  {
    name: { type: String, required: true, trim: true },
    clientName: { type: String, required: true, trim: true },
    client: { type: Schema.Types.ObjectId, ref: 'Client' },
    description: { type: String, trim: true },
    totalFeeCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
    status: { type: String, enum: PROJECT_STATUSES, required: true, default: 'PLANNED' },
    startDate: Date,
    expectedEndDate: Date,
    actualEndDate: Date,
    estimatedDurationWeeks: { type: Number, required: true, min: 0 },
    estimatedRemainingCostCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
    assignedEmployees: { type: [assignmentSchema], default: [] },
    estimateId: { type: Schema.Types.ObjectId, ref: 'Estimate' },
    invoiceId: { type: Schema.Types.ObjectId, ref: 'Invoice' },
  },
  { timestamps: true },
);

export const Project = model<IProject>('Project', projectSchema);
