import type { IDocumentLineItem } from '../models/DocumentLineItem';
import { AppError } from '../utils/errors';

export interface DocumentTotals {
  lineItems: (IDocumentLineItem & { amountCents: number })[];
  subtotalCents: number;
  discountPercentage: number;
  discountCents: number;
  totalCents: number;
}

/**
 * The backend is the only source of truth for money on these documents — the frontend sends
 * quantities/unit prices/descriptions, never a total, and this recomputes everything server-side.
 */
export const computeDocumentTotals = (lineItems: IDocumentLineItem[], discountPercentage: number): DocumentTotals => {
  if (lineItems.length === 0) throw new AppError('At least one line item is required');

  const pricedLineItems = lineItems.map((item) => ({
    code: item.code,
    title: item.title,
    description: item.description,
    quantity: item.quantity,
    unitPriceCents: item.unitPriceCents,
    amountCents: Math.round(item.quantity * item.unitPriceCents),
  }));

  const subtotalCents = pricedLineItems.reduce((sum, item) => sum + item.amountCents, 0);
  const discountCents = Math.round((subtotalCents * discountPercentage) / 100);
  const totalCents = subtotalCents - discountCents;

  return { lineItems: pricedLineItems, subtotalCents, discountPercentage, discountCents, totalCents };
};
