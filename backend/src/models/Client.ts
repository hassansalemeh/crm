import { Schema, model, type HydratedDocument } from 'mongoose';

export interface IClient {
  name: string;
  contactName?: string;
  email?: string;
  phone?: string;
  notes?: string;
}

export type ClientDocument = HydratedDocument<IClient>;

const clientSchema = new Schema<IClient>(
  {
    name: { type: String, required: true, trim: true },
    contactName: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    notes: { type: String, trim: true },
  },
  { timestamps: true },
);

clientSchema.index({ name: 1 });

export const Client = model<IClient>('Client', clientSchema);
