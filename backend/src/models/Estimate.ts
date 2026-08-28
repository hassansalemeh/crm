import { Schema, model, Types, type HydratedDocument } from 'mongoose';
import { documentLineItemSchema, type IDocumentLineItem } from './DocumentLineItem';

export const ESTIMATE_STATUSES = ['DRAFT', 'SENT', 'NEGOTIATING', 'ACCEPTED', 'REJECTED', 'EXPIRED'] as const;
export type EstimateStatus = (typeof ESTIMATE_STATUSES)[number];

/**
 * A payment milestone the owner schedules while building the estimate. Deliberately NOT tied to a
 * specific line item (no lineItemId) — a single service can be split across several payments, and a
 * single payment can cover several line items, so the schedule is its own flat list on the estimate.
 * These become real Payment documents only at conversion time; until then they have zero financial effect.
 */
export interface IEstimatePaymentMilestone {
  name: string;
  amountCents: number;
  dueDate: Date;
}

const estimatePaymentMilestoneSchema = new Schema<IEstimatePaymentMilestone>(
  {
    name: { type: String, required: true, trim: true },
    amountCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
    dueDate: { type: Date, required: true },
  },
  { _id: false },
);

export interface IEstimate {
  number: string;
  client: Types.ObjectId;
  projectName: string;
  lineItems: IDocumentLineItem[];
  paymentMilestones: IEstimatePaymentMilestone[];
  discountPercentage: number;
  paymentTermsText?: string;
  timelineText?: string;
  notesText?: string;
  validUntil?: Date;
  status: EstimateStatus;
  invoiceId?: Types.ObjectId;
  sentAt?: Date;
  acceptedAt?: Date;
  rejectedAt?: Date;
  createdBy: Types.ObjectId;
}

export type EstimateDocument = HydratedDocument<IEstimate>;

const estimateSchema = new Schema<IEstimate>(
  {
    number: { type: String, required: true, unique: true, trim: true },
    client: { type: Schema.Types.ObjectId, ref: 'Client', required: true },
    projectName: { type: String, required: true, trim: true },
    lineItems: { type: [documentLineItemSchema], default: [] },
    paymentMilestones: { type: [estimatePaymentMilestoneSchema], default: [] },
    discountPercentage: { type: Number, required: true, min: 0, max: 100, default: 0 },
    paymentTermsText: { type: String, trim: true },
    timelineText: { type: String, trim: true },
    notesText: { type: String, trim: true },
    validUntil: { type: Date },
    status: { type: String, enum: ESTIMATE_STATUSES, required: true, default: 'DRAFT' },
    invoiceId: { type: Schema.Types.ObjectId, ref: 'Invoice' },
    sentAt: Date,
    acceptedAt: Date,
    rejectedAt: Date,
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

estimateSchema.index({ status: 1 });
estimateSchema.index({ client: 1 });

export const Estimate = model<IEstimate>('Estimate', estimateSchema);
