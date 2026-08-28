import type { Types } from 'mongoose';
import { Invoice, INVOICE_STATUSES, type InvoiceDocument, type InvoiceStatus } from '../models/Invoice';
import { Payment } from '../models/Payment';
import { AppError } from '../utils/errors';
import { computeDocumentTotals } from './commercialDocumentService';

export const listInvoices = (status?: InvoiceStatus) =>
  Invoice.find(status ? { status } : {})
    .populate('client', 'name contactName email phone')
    .populate('project', 'name status')
    .sort({ createdAt: -1 });

export const getInvoice = async (id: string): Promise<InvoiceDocument> => {
  const invoice = await Invoice.findById(id).populate('client', 'name contactName email phone').populate('project', 'name status');
  if (!invoice) throw new AppError('Invoice not found', 404);
  return invoice;
};

export const setInvoiceStatus = async (id: string, status: InvoiceStatus): Promise<InvoiceDocument> => {
  if (!INVOICE_STATUSES.includes(status)) throw new AppError('Invalid status');
  const invoice = await getInvoice(id);

  invoice.status = status;
  if (status === 'SENT' && !invoice.sentAt) invoice.sentAt = new Date();
  if (status === 'CANCELLED' && !invoice.cancelledAt) invoice.cancelledAt = new Date();

  await invoice.save();
  return invoice;
};

export const getInvoiceTotals = (invoice: InvoiceDocument) => computeDocumentTotals(invoice.lineItems, invoice.discountPercentage);

export const getInvoicePayments = (invoiceId: string) => Payment.find({ invoiceId }).sort({ dueDate: 1 });

/**
 * Raw insert with no "must be non-empty" guard — used both by the manual add-milestone endpoint
 * (which enforces non-empty itself) and by estimate conversion, where an estimate with no schedule
 * defined yet is a valid state and should simply produce an invoice/project with no payments.
 */
export const createPaymentMilestoneRecords = (
  projectId: Types.ObjectId,
  invoiceId: Types.ObjectId,
  milestones: { name: string; amountCents: number; dueDate: Date }[],
): Promise<InstanceType<typeof Payment>[]> =>
  Payment.insertMany(
    milestones.map((milestone) => ({
      project: projectId,
      invoiceId,
      name: milestone.name,
      amountCents: milestone.amountCents,
      dueDate: milestone.dueDate,
      status: 'EXPECTED',
    })),
  );

export const addPaymentMilestones = async (
  invoiceId: string,
  milestones: { name: string; amountCents: number; dueDate: Date }[],
): Promise<InstanceType<typeof Payment>[]> => {
  const invoice = await getInvoice(invoiceId);
  if (!invoice.project) throw new AppError('This invoice has no associated project yet', 409);
  if (milestones.length === 0) throw new AppError('At least one payment milestone is required');

  return createPaymentMilestoneRecords(invoice.project, invoice._id, milestones);
};

export const getInvoicePaymentStatus = async (
  invoiceId: string,
): Promise<{ collectedCents: number; remainingCents: number; derivedStatus: string }> => {
  const invoice = await getInvoice(invoiceId);
  const totals = getInvoiceTotals(invoice);
  const payments = await getInvoicePayments(invoiceId);

  const collectedCents = payments.filter((payment) => payment.status === 'RECEIVED').reduce((sum, payment) => sum + payment.amountCents, 0);
  const remainingCents = Math.max(0, totals.totalCents - collectedCents);
  const hasOverdue = payments.some((payment) => payment.status === 'EXPECTED' && payment.dueDate.getTime() < Date.now());

  // Real collected money always wins, regardless of whether anyone remembered to click "mark as sent" —
  // the stored lifecycle status (DRAFT/SENT/CANCELLED) is only the fallback when no money is involved yet.
  let derivedStatus = invoice.status as string;
  if (remainingCents === 0 && collectedCents > 0) derivedStatus = 'PAID';
  else if (collectedCents > 0) derivedStatus = 'PARTIALLY_PAID';
  else if (hasOverdue && invoice.status !== 'CANCELLED') derivedStatus = 'OVERDUE';

  return { collectedCents, remainingCents, derivedStatus };
};
