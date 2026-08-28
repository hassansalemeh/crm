import { Schema, model, Types, type HydratedDocument } from 'mongoose';

export const TASK_PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export interface ITask {
  project: Types.ObjectId;
  assignedEmployee: Types.ObjectId;
  title: string;
  description?: string;
  startDate?: Date;
  dueDate: Date;
  priority: TaskPriority;
  status: TaskStatus;
  estimatedMinutes?: number;
  createdBy: Types.ObjectId;
}

export type TaskDocument = HydratedDocument<ITask>;

const taskSchema = new Schema<ITask>(
  {
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    assignedEmployee: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    startDate: { type: Date },
    dueDate: { type: Date, required: true },
    priority: { type: String, enum: TASK_PRIORITIES, required: true, default: 'NORMAL' },
    status: { type: String, enum: TASK_STATUSES, required: true, default: 'TODO' },
    estimatedMinutes: { type: Number, min: 1, validate: Number.isInteger },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

taskSchema.index({ project: 1 });
taskSchema.index({ assignedEmployee: 1 });
taskSchema.index({ dueDate: 1 });
taskSchema.index({ status: 1 });

export const Task = model<ITask>('Task', taskSchema);
