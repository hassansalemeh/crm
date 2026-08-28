import type { AuthRequest } from '../middleware/auth';
import { ESTIMATE_STATUSES, type IEstimatePaymentMilestone } from '../models/Estimate';
import type { IDocumentLineItem } from '../models/DocumentLineItem';
import * as estimateService from '../services/estimateService';
import { streamCommercialDocumentPdf } from '../services/pdfService';
import { AppError, asyncHandler } from '../utils/errors';
import {
  optionalDate,
  optionalEnum,
  optionalPercentage,
  optionalString,
  requireDate,
  requireEnum,
  requireNonNegativeCents,
  requireObjectId,
  requireString,
} from '../utils/validation';

export const parseLineItems = (value: unknown): IDocumentLineItem[] => {
  if (!Array.isArray(value) || value.length === 0) throw new AppError('lineItems must be a non-empty array');

  return value.map((item, index) => {
    if (!item || typeof item !== 'object') throw new AppError(`lineItems[${index}] must be an object`);
    const record = item as Record<string, unknown>;
    const quantity = record.quantity;
    if (typeof quantity !== 'number' || !Number.isFinite(quantity) || quantity <= 0) {
      throw new AppError(`lineItems[${index}].quantity must be a positive number`);
    }

    return {
      code: optionalString(record.code),
      title: requireString(record.title, `lineItems[${index}].title`),
      description: optionalString(record.description),
      quantity,
      unitPriceCents: requireNonNegativeCents(record.unitPriceCents, `lineItems[${index}].unitPriceCents`),
    };
  });
};

// Undefined means "not provided" (create defaults to no schedule yet; update leaves it untouched).
// Unlike line items, an empty/missing schedule is valid — the owner can still fill it in before converting.
export const parsePaymentMilestones = (value: unknown): IEstimatePaymentMilestone[] | undefined => {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) throw new AppError('paymentMilestones must be an array');

  return value.map((item, index) => {
    if (!item || typeof item !== 'object') throw new AppError(`paymentMilestones[${index}] must be an object`);
    const record = item as Record<string, unknown>;
    return {
      name: requireString(record.name, `paymentMilestones[${index}].name`),
      amountCents: requireNonNegativeCents(record.amountCents, `paymentMilestones[${index}].amountCents`),
      dueDate: requireDate(record.dueDate, `paymentMilestones[${index}].dueDate`),
    };
  });
};

export const listEstimates = asyncHandler(async (req, res) => {
  const query = req.query as Record<string, string | undefined>;
  const estimates = await estimateService.listEstimates(optionalEnum(query.status, ESTIMATE_STATUSES, 'status'));
  res.json({ status: 'success', data: { estimates } });
});

export const getEstimate = asyncHandler(async (req, res) => {
  const estimate = await estimateService.getEstimate(requireObjectId(req.params.id));
  res.json({ status: 'success', data: { estimate, totals: estimateService.getEstimateTotals(estimate) } });
});

export const createEstimate = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  const body = req.body as Record<string, unknown>;

  const estimate = await estimateService.createEstimate(
    {
      client: requireObjectId(body.client, 'client'),
      projectName: requireString(body.projectName, 'projectName'),
      lineItems: parseLineItems(body.lineItems),
      paymentMilestones: parsePaymentMilestones(body.paymentMilestones),
      discountPercentage: optionalPercentage(body.discountPercentage, 'discountPercentage'),
      paymentTermsText: optionalString(body.paymentTermsText),
      timelineText: optionalString(body.timelineText),
      notesText: optionalString(body.notesText),
      validUntil: optionalDate(body.validUntil, 'validUntil'),
    },
    authReq.authUser!.id,
  );

  res.status(201).json({ status: 'success', data: { estimate, totals: estimateService.getEstimateTotals(estimate) } });
});

export const updateEstimate = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;

  const estimate = await estimateService.updateEstimate(requireObjectId(req.params.id), {
    client: body.client !== undefined ? requireObjectId(body.client, 'client') : undefined,
    projectName: body.projectName !== undefined ? requireString(body.projectName, 'projectName') : undefined,
    lineItems: body.lineItems !== undefined ? parseLineItems(body.lineItems) : undefined,
    paymentMilestones: parsePaymentMilestones(body.paymentMilestones),
    discountPercentage: optionalPercentage(body.discountPercentage, 'discountPercentage'),
    paymentTermsText: optionalString(body.paymentTermsText),
    timelineText: optionalString(body.timelineText),
    notesText: optionalString(body.notesText),
    validUntil: optionalDate(body.validUntil, 'validUntil'),
  });

  res.json({ status: 'success', data: { estimate, totals: estimateService.getEstimateTotals(estimate) } });
});

export const setEstimateStatus = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const estimate = await estimateService.setEstimateStatus(
    requireObjectId(req.params.id),
    requireEnum(body.status, ESTIMATE_STATUSES, 'status'),
  );
  res.json({ status: 'success', data: { estimate } });
});

export const convertEstimateToInvoice = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  const result = await estimateService.convertEstimateToInvoice(requireObjectId(req.params.id), authReq.authUser!.id);
  res.status(201).json({ status: 'success', data: result });
});

export const getEstimatePdf = asyncHandler(async (req, res) => {
  const estimate = await estimateService.getEstimate(requireObjectId(req.params.id));
  const totals = estimateService.getEstimateTotals(estimate);
  const client = estimate.client as unknown as { name: string; contactName?: string; email?: string; phone?: string };

  streamCommercialDocumentPdf(res, {
    kind: 'QUOTATION',
    number: estimate.number,
    documentDateLabel: 'Estimate Date',
    documentDate: (estimate as unknown as { createdAt: Date }).createdAt,
    secondaryDateLabel: estimate.validUntil ? 'Valid Until' : undefined,
    secondaryDate: estimate.validUntil,
    headlineLabel: 'Grand Total (USD)',
    headlineCents: totals.totalCents,
    projectName: estimate.projectName,
    client,
    lineItems: totals.lineItems,
    subtotalCents: totals.subtotalCents,
    discountPercentage: totals.discountPercentage,
    discountCents: totals.discountCents,
    totalCents: totals.totalCents,
    paymentTermsText: estimate.paymentTermsText,
    timelineText: estimate.timelineText,
    notesText: estimate.notesText,
  });
});
