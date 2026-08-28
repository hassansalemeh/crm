import { Schema } from 'mongoose';

/** Shared line-item shape for Estimates and Invoices. Not a standalone model — embedded only. */
export interface IDocumentLineItem {
  code?: string;
  title: string;
  description?: string;
  quantity: number;
  unitPriceCents: number;
}

export const documentLineItemSchema = new Schema<IDocumentLineItem>(
  {
    code: { type: String, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    quantity: { type: Number, required: true, min: 0 },
    unitPriceCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
  },
  { _id: false },
);
