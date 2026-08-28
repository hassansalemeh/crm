import { Schema, model } from 'mongoose';

/** Backs atomic, gap-free sequential numbering for customer-facing documents (EST-0001, INV-0001, ...). */
export interface IDocumentCounter {
  key: string;
  seq: number;
}

const documentCounterSchema = new Schema<IDocumentCounter>({
  key: { type: String, required: true, unique: true },
  seq: { type: Number, required: true, default: 0 },
});

export const DocumentCounter = model<IDocumentCounter>('DocumentCounter', documentCounterSchema);
