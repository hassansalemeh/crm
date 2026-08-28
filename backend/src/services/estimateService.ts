import type { Types } from 'mongoose';
import { Estimate, ESTIMATE_STATUSES, type EstimateDocument, type EstimateStatus, type IEstimatePaymentMilestone } from '../models/Estimate';
import { Client } from '../models/Client';
import { Invoice } from '../models/Invoice';
import { Project } from '../models/Project';
import type { IDocumentLineItem } from '../models/DocumentLineItem';
import { AppError } from '../utils/errors';
import { computeDocumentTotals } from './commercialDocumentService';
import { getNextDocumentNumber } from './documentNumberService';
import { createPaymentMilestoneRecords } from './invoiceService';

export interface EstimateInput {
  client: string;
  projectName: string;
  lineItems: IDocumentLineItem[];
  paymentMilestones?: IEstimatePaymentMilestone[];
  discountPercentage?: number;
  paymentTermsText?: string;
  timelineText?: string;
  notesText?: string;
  validUntil?: Date;
}

export const listEstimates = (status?: EstimateStatus) =>
  Estimate.find(status ? { status } : {})
    .populate('client', 'name contactName email phone')
    .sort({ createdAt: -1 });

export const getEstimate = async (id: string): Promise<EstimateDocument> => {
  const estimate = await Estimate.findById(id).populate('client', 'name contactName email phone');
  if (!estimate) throw new AppError('Estimate not found', 404);
  return estimate;
};

const assertClientExists = async (clientId: string) => {
  const client = await Client.findById(clientId);
  if (!client) throw new AppError('Client not found', 404);
  return client;
};

export const createEstimate = async (input: EstimateInput, createdBy: string): Promise<EstimateDocument> => {
  await assertClientExists(input.client);
  computeDocumentTotals(input.lineItems, input.discountPercentage ?? 0); // validates line items up front

  const number = await getNextDocumentNumber('ESTIMATE');

  return Estimate.create({
    number,
    client: input.client,
    projectName: input.projectName,
    lineItems: input.lineItems,
    paymentMilestones: input.paymentMilestones ?? [],
    discountPercentage: input.discountPercentage ?? 0,
    paymentTermsText: input.paymentTermsText,
    timelineText: input.timelineText,
    notesText: input.notesText,
    validUntil: input.validUntil,
    status: 'DRAFT',
    createdBy,
  });
};

const assertEditable = (estimate: EstimateDocument) => {
  if (estimate.invoiceId) throw new AppError('This estimate has already been converted to an invoice and can no longer be edited', 409);
};

export const updateEstimate = async (id: string, input: Partial<EstimateInput>): Promise<EstimateDocument> => {
  const estimate = await getEstimate(id);
  assertEditable(estimate);

  if (input.client !== undefined) {
    await assertClientExists(input.client);
    estimate.client = input.client as unknown as typeof estimate.client;
  }
  if (input.projectName !== undefined) estimate.projectName = input.projectName;
  if (input.lineItems !== undefined) estimate.lineItems = input.lineItems;
  if (input.paymentMilestones !== undefined) estimate.paymentMilestones = input.paymentMilestones;
  if (input.discountPercentage !== undefined) estimate.discountPercentage = input.discountPercentage;
  if (input.paymentTermsText !== undefined) estimate.paymentTermsText = input.paymentTermsText;
  if (input.timelineText !== undefined) estimate.timelineText = input.timelineText;
  if (input.notesText !== undefined) estimate.notesText = input.notesText;
  if (input.validUntil !== undefined) estimate.validUntil = input.validUntil;

  computeDocumentTotals(estimate.lineItems, estimate.discountPercentage); // re-validate after edits

  // Editing a sent/negotiating proposal doesn't silently revert it to draft, but a fresh edit
  // after the client rejected/let it lapse reopens it for another round.
  if (estimate.status === 'REJECTED' || estimate.status === 'EXPIRED') estimate.status = 'DRAFT';

  await estimate.save();
  return estimate;
};

const NON_CONVERTIBLE_STATUSES: EstimateStatus[] = ['REJECTED', 'EXPIRED'];

export const setEstimateStatus = async (id: string, status: EstimateStatus): Promise<EstimateDocument> => {
  const estimate = await getEstimate(id);
  assertEditable(estimate);
  if (!ESTIMATE_STATUSES.includes(status)) throw new AppError('Invalid status');

  estimate.status = status;
  if (status === 'SENT' && !estimate.sentAt) estimate.sentAt = new Date();
  if (status === 'ACCEPTED' && !estimate.acceptedAt) estimate.acceptedAt = new Date();
  if (status === 'REJECTED' && !estimate.rejectedAt) estimate.rejectedAt = new Date();

  await estimate.save();
  return estimate;
};

export const convertEstimateToInvoice = async (
  id: string,
  createdBy: string,
): Promise<{ estimate: EstimateDocument; invoice: InstanceType<typeof Invoice>; project: InstanceType<typeof Project> }> => {
  const estimate = await getEstimate(id);
  assertEditable(estimate);

  if (NON_CONVERTIBLE_STATUSES.includes(estimate.status)) {
    throw new AppError(`A ${estimate.status.toLowerCase()} estimate cannot be converted to an invoice`, 409);
  }

  // getEstimate() already populates `client`, so use it directly rather than re-resolving —
  // calling .toString() on the populated document (not an ObjectId) would produce garbage here.
  const client = estimate.client as unknown as { _id: Types.ObjectId; name: string };
  if (!client?.name) throw new AppError('Client not found', 404);

  const totals = computeDocumentTotals(estimate.lineItems, estimate.discountPercentage);

  const invoiceNumber = await getNextDocumentNumber('INVOICE');

  const invoice = await Invoice.create({
    number: invoiceNumber,
    client: client._id,
    estimateId: estimate._id,
    projectName: estimate.projectName,
    lineItems: estimate.lineItems,
    discountPercentage: estimate.discountPercentage,
    paymentTermsText: estimate.paymentTermsText,
    timelineText: estimate.timelineText,
    notesText: estimate.notesText,
    invoiceDate: new Date(),
    status: 'DRAFT',
    createdBy,
  });

  const project = await Project.create({
    name: estimate.projectName,
    clientName: client.name,
    client: client._id,
    totalFeeCents: totals.totalCents,
    status: 'WAITING_PAYMENT',
    estimatedDurationWeeks: 0,
    estimatedRemainingCostCents: 0,
    assignedEmployees: [],
    estimateId: estimate._id,
    invoiceId: invoice._id,
  });

  invoice.project = project._id;
  await invoice.save();

  // Payment milestones were scheduled against the final, possibly-negotiated line items above —
  // never against an earlier draft — because they live on this same estimate document.
  if (estimate.paymentMilestones.length > 0) {
    await createPaymentMilestoneRecords(
      project._id,
      invoice._id,
      estimate.paymentMilestones.map((milestone) => ({
        name: milestone.name,
        amountCents: milestone.amountCents,
        dueDate: milestone.dueDate,
      })),
    );
  }

  estimate.status = 'ACCEPTED';
  if (!estimate.acceptedAt) estimate.acceptedAt = new Date();
  estimate.invoiceId = invoice._id;
  await estimate.save();

  return { estimate, invoice, project };
};

export const getEstimateTotals = (estimate: Pick<IEstimateLike, 'lineItems' | 'discountPercentage'>) =>
  computeDocumentTotals(estimate.lineItems, estimate.discountPercentage);

interface IEstimateLike {
  lineItems: IDocumentLineItem[];
  discountPercentage: number;
}
