import { INVOICE_STATUSES } from '../models/Invoice';
import * as invoiceService from '../services/invoiceService';
import { streamCommercialDocumentPdf } from '../services/pdfService';
import { AppError, asyncHandler } from '../utils/errors';
import { optionalEnum, requireDate, requireEnum, requireNonNegativeCents, requireObjectId, requireString } from '../utils/validation';

export const listInvoices = asyncHandler(async (req, res) => {
  const query = req.query as Record<string, string | undefined>;
  const invoices = await invoiceService.listInvoices(optionalEnum(query.status, INVOICE_STATUSES, 'status'));
  res.json({ status: 'success', data: { invoices } });
});

export const getInvoice = asyncHandler(async (req, res) => {
  const invoiceId = requireObjectId(req.params.id);
  const invoice = await invoiceService.getInvoice(invoiceId);
  const [payments, paymentStatus] = await Promise.all([
    invoiceService.getInvoicePayments(invoiceId),
    invoiceService.getInvoicePaymentStatus(invoiceId),
  ]);

  res.json({
    status: 'success',
    data: { invoice, totals: invoiceService.getInvoiceTotals(invoice), payments, paymentStatus },
  });
});

export const setInvoiceStatus = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const invoice = await invoiceService.setInvoiceStatus(requireObjectId(req.params.id), requireEnum(body.status, INVOICE_STATUSES, 'status'));
  res.json({ status: 'success', data: { invoice } });
});

export const listInvoicePayments = asyncHandler(async (req, res) => {
  const payments = await invoiceService.getInvoicePayments(requireObjectId(req.params.id));
  res.json({ status: 'success', data: { payments } });
});

export const addPaymentMilestones = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const milestonesInput = body.milestones;
  if (!Array.isArray(milestonesInput) || milestonesInput.length === 0) {
    throw new AppError('milestones must be a non-empty array');
  }

  const milestones = milestonesInput.map((item, index) => {
    if (!item || typeof item !== 'object') throw new AppError(`milestones[${index}] must be an object`);
    const record = item as Record<string, unknown>;
    return {
      name: requireString(record.name, `milestones[${index}].name`),
      amountCents: requireNonNegativeCents(record.amountCents, `milestones[${index}].amountCents`),
      dueDate: requireDate(record.dueDate, `milestones[${index}].dueDate`),
    };
  });

  const payments = await invoiceService.addPaymentMilestones(requireObjectId(req.params.id), milestones);
  res.status(201).json({ status: 'success', data: { payments } });
});

export const getInvoicePdf = asyncHandler(async (req, res) => {
  const invoiceId = requireObjectId(req.params.id);
  const invoice = await invoiceService.getInvoice(invoiceId);
  const totals = invoiceService.getInvoiceTotals(invoice);
  const payments = await invoiceService.getInvoicePayments(invoiceId);
  const client = invoice.client as unknown as { name: string; contactName?: string; email?: string; phone?: string };

  const receivedPayments = payments.filter((payment) => payment.status === 'RECEIVED' && payment.receivedDate);
  const collectedCents = receivedPayments.reduce((sum, payment) => sum + payment.amountCents, 0);

  streamCommercialDocumentPdf(res, {
    kind: 'INVOICE',
    number: invoice.number,
    documentDateLabel: 'Invoice Date',
    documentDate: invoice.invoiceDate,
    secondaryDateLabel: invoice.dueDate ? 'Payment Due' : undefined,
    secondaryDate: invoice.dueDate,
    headlineLabel: 'Amount Due (USD)',
    headlineCents: Math.max(0, totals.totalCents - collectedCents),
    projectName: invoice.projectName,
    client,
    lineItems: totals.lineItems,
    subtotalCents: totals.subtotalCents,
    discountPercentage: totals.discountPercentage,
    discountCents: totals.discountCents,
    totalCents: totals.totalCents,
    collectedLines: receivedPayments.map((payment) => ({
      label: `Payment received ${payment.receivedDate ? payment.receivedDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : ''}:`,
      amountCents: payment.amountCents,
    })),
    amountDueCents: Math.max(0, totals.totalCents - collectedCents),
    paymentTermsText: invoice.paymentTermsText,
    timelineText: invoice.timelineText,
    notesText: invoice.notesText,
  });
});
