import { Schema, model, Types, type HydratedDocument } from 'mongoose';
import { documentLineItemSchema, type IDocumentLineItem } from './DocumentLineItem';

export const INVOICE_STATUSES = ['DRAFT', 'SENT', 'CANCELLED'] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export interface IInvoice {
  number: string;
  client: Types.ObjectId;
  estimateId?: Types.ObjectId;
  project?: Types.ObjectId;
  projectName: string;
  lineItems: IDocumentLineItem[];
  discountPercentage: number;
  paymentTermsText?: string;
  timelineText?: string;
  notesText?: string;
  invoiceDate: Date;
  dueDate?: Date;
  status: InvoiceStatus;
  sentAt?: Date;
  cancelledAt?: Date;
  createdBy: Types.ObjectId;
}

export type InvoiceDocument = HydratedDocument<IInvoice>;

const invoiceSchema = new Schema<IInvoice>(
  {
    number: { type: String, required: true, unique: true, trim: true },
    client: { type: Schema.Types.ObjectId, ref: 'Client', required: true },
    estimateId: { type: Schema.Types.ObjectId, ref: 'Estimate' },
    project: { type: Schema.Types.ObjectId, ref: 'Project' },
    projectName: { type: String, required: true, trim: true },
    lineItems: { type: [documentLineItemSchema], default: [] },
    discountPercentage: { type: Number, required: true, min: 0, max: 100, default: 0 },
    paymentTermsText: { type: String, trim: true },
    timelineText: { type: String, trim: true },
    notesText: { type: String, trim: true },
    invoiceDate: { type: Date, required: true, default: Date.now },
    dueDate: { type: Date },
    status: { type: String, enum: INVOICE_STATUSES, required: true, default: 'DRAFT' },
    sentAt: Date,
    cancelledAt: Date,
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

invoiceSchema.index({ status: 1 });
invoiceSchema.index({ client: 1 });
invoiceSchema.index({ project: 1 });

export const Invoice = model<IInvoice>('Invoice', invoiceSchema);
