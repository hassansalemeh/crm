import { Schema, model, Types, type HydratedDocument } from 'mongoose';

export const TIME_ENTRY_SOURCES = ['TIMER', 'MANUAL'] as const;
export type TimeEntrySource = (typeof TIME_ENTRY_SOURCES)[number];

export interface ITimeEntry {
  employee: Types.ObjectId;
  project: Types.ObjectId;
  task?: Types.ObjectId;
  startedAt: Date;
  endedAt?: Date;
  durationMinutes?: number;
  description?: string;
  note?: string;
  source: TimeEntrySource;
  createdBy: Types.ObjectId;
}

export type TimeEntryDocument = HydratedDocument<ITimeEntry>;

const timeEntrySchema = new Schema<ITimeEntry>(
  {
    employee: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    task: { type: Schema.Types.ObjectId, ref: 'Task' },
    startedAt: { type: Date, required: true },
    endedAt: { type: Date },
    durationMinutes: { type: Number, min: 1, validate: Number.isInteger },
    description: { type: String, trim: true },
    note: { type: String, trim: true },
    source: { type: String, enum: TIME_ENTRY_SOURCES, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

timeEntrySchema.index({ employee: 1, startedAt: -1 });
timeEntrySchema.index({ project: 1, startedAt: -1 });
timeEntrySchema.index({ task: 1, startedAt: -1 });
timeEntrySchema.index({ employee: 1, task: 1 });
// Only one active (endedAt not set) timer per employee.
timeEntrySchema.index(
  { employee: 1 },
  { unique: true, partialFilterExpression: { endedAt: { $exists: false } } },
);

export const TimeEntry = model<ITimeEntry>('TimeEntry', timeEntrySchema);
