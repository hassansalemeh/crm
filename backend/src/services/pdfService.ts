import PDFDocument from 'pdfkit';
import type { Response } from 'express';
import type { IDocumentLineItem } from '../models/DocumentLineItem';
import { fromCents } from '../utils/money';

const PAGE = { width: 612, height: 792, margin: 50 };
const INK = '#171717';
const MUTED = '#6b6b6b';
const FAINT = '#9a9a9a';
const RULE = '#dcdad5';

const money = (cents: number): string =>
  `$${fromCents(cents).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatDate = (date: Date): string => date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

export interface CommercialDocumentPdfInput {
  kind: 'QUOTATION' | 'INVOICE';
  number: string;
  documentDateLabel: string;
  documentDate: Date;
  secondaryDateLabel?: string;
  secondaryDate?: Date;
  headlineLabel: string;
  headlineCents: number;
  projectName: string;
  client: { name: string; contactName?: string; email?: string; phone?: string };
  lineItems: (IDocumentLineItem & { amountCents: number })[];
  subtotalCents: number;
  discountPercentage: number;
  discountCents: number;
  totalCents: number;
  collectedLines?: { label: string; amountCents: number }[];
  amountDueCents?: number;
  paymentTermsText?: string;
  timelineText?: string;
  notesText?: string;
}

const COMPANY_LINES = [
  'Hazmieh | Said Freiha str.',
  'Ferekh Bldg. | First floor',
  'Beirut, Beyrouth',
  'Lebanon',
  '',
  'Phone: +961 5 453306',
  'Mobile: +961 3 898 658 | +961 3 077605 | +961 70 653 987',
  'www.nextudio.co',
];

const drawHeader = (doc: PDFKit.PDFDocument, input: CommercialDocumentPdfInput) => {
  const top = PAGE.margin;

  doc.font('Helvetica-Bold').fontSize(20).fillColor(INK).text('NEXTUDIO', PAGE.margin, top);
  doc.font('Helvetica').fontSize(9).fillColor(MUTED).text('architects', PAGE.margin, top + 22, { characterSpacing: 1.5 });

  doc.font('Helvetica').fontSize(26).fillColor(INK).text(input.kind, PAGE.margin, top, { align: 'right', width: PAGE.width - PAGE.margin * 2 });
  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor(MUTED)
    .text(input.projectName.toUpperCase(), PAGE.margin, top + 30, { align: 'right', width: PAGE.width - PAGE.margin * 2 });

  doc.font('Helvetica-Bold').fontSize(9).fillColor(INK).text('Nextudio.co', PAGE.margin, top + 52, { align: 'right', width: PAGE.width - PAGE.margin * 2 });
  doc.font('Helvetica').fontSize(9).fillColor(MUTED);
  COMPANY_LINES.forEach((line) => {
    doc.text(line, PAGE.margin, doc.y, { align: 'right', width: PAGE.width - PAGE.margin * 2 });
  });

  doc.moveDown(1.5);
  doc.moveTo(PAGE.margin, doc.y).lineTo(PAGE.width - PAGE.margin, doc.y).strokeColor(RULE).lineWidth(1).stroke();
  doc.moveDown(1);
};

const drawBillToAndMeta = (doc: PDFKit.PDFDocument, input: CommercialDocumentPdfInput) => {
  const startY = doc.y;
  const colWidth = (PAGE.width - PAGE.margin * 2) / 2;

  doc.font('Helvetica').fontSize(8).fillColor(FAINT).text('BILL TO', PAGE.margin, startY, { characterSpacing: 1 });
  doc.font('Helvetica-Bold').fontSize(11).fillColor(INK).text(input.client.name, PAGE.margin, startY + 14);
  doc.font('Helvetica').fontSize(10).fillColor(MUTED);
  if (input.client.contactName) doc.text(input.client.contactName, PAGE.margin, doc.y + 2);
  if (input.client.phone) doc.text(input.client.phone, PAGE.margin, doc.y + 2);
  if (input.client.email) doc.text(input.client.email, PAGE.margin, doc.y + 2);

  const metaX = PAGE.margin + colWidth;
  const metaLabel = (label: string, value: string, y: number, emphasis = false) => {
    doc.font('Helvetica').fontSize(9).fillColor(MUTED).text(label, metaX, y, { width: colWidth * 0.55, align: 'right' });
    doc
      .font(emphasis ? 'Helvetica-Bold' : 'Helvetica')
      .fontSize(emphasis ? 12 : 10)
      .fillColor(INK)
      .text(value, metaX + colWidth * 0.55 + 8, y - (emphasis ? 1 : 0), { width: colWidth * 0.45 - 8, align: 'right' });
  };

  let metaY = startY;
  metaLabel(`${input.kind === 'QUOTATION' ? 'Estimate' : 'Invoice'} Number:`, input.number, metaY);
  metaY += 16;
  metaLabel(input.documentDateLabel, formatDate(input.documentDate), metaY);
  metaY += 16;
  if (input.secondaryDateLabel && input.secondaryDate) {
    metaLabel(input.secondaryDateLabel, formatDate(input.secondaryDate), metaY);
    metaY += 16;
  }
  metaY += 4;
  metaLabel(`${input.headlineLabel}:`, money(input.headlineCents), metaY, true);

  doc.y = Math.max(doc.y, metaY + 20) + 12;
};

const TABLE_COLS = { service: 0.5, qty: 0.14, unit: 0.16, amount: 0.2 };

const drawTableHeader = (doc: PDFKit.PDFDocument) => {
  const width = PAGE.width - PAGE.margin * 2;
  const y = doc.y;
  doc.rect(PAGE.margin, y, width, 24).fill(INK);
  doc.font('Helvetica-Bold').fontSize(9).fillColor('#ffffff');
  doc.text('Services', PAGE.margin + 8, y + 7, { width: width * TABLE_COLS.service });
  doc.text('Quantity', PAGE.margin + width * TABLE_COLS.service, y + 7, { width: width * TABLE_COLS.qty, align: 'right' });
  doc.text('Unit Price', PAGE.margin + width * (TABLE_COLS.service + TABLE_COLS.qty), y + 7, { width: width * TABLE_COLS.unit, align: 'right' });
  doc.text('Amount', PAGE.margin + width * (TABLE_COLS.service + TABLE_COLS.qty + TABLE_COLS.unit), y + 7, {
    width: width * TABLE_COLS.amount - 8,
    align: 'right',
  });
  doc.y = y + 24 + 10;
};

const ensureSpace = (doc: PDFKit.PDFDocument, needed: number) => {
  if (doc.y + needed > PAGE.height - PAGE.margin - 30) {
    doc.addPage();
    doc.y = PAGE.margin;
    drawTableHeader(doc);
  }
};

const drawLineItem = (doc: PDFKit.PDFDocument, item: IDocumentLineItem & { amountCents: number }) => {
  const width = PAGE.width - PAGE.margin * 2;
  const serviceWidth = width * TABLE_COLS.service - 8;
  const title = item.code ? `${item.code} - ${item.title}` : item.title;

  ensureSpace(doc, 40);
  const rowStartY = doc.y;

  doc.font('Helvetica-Bold').fontSize(10).fillColor(INK).text(title, PAGE.margin, rowStartY, { width: serviceWidth });
  const afterTitleY = doc.y;

  doc.font('Helvetica').fontSize(9).fillColor(MUTED);
  doc.text(String(item.quantity), PAGE.margin + width * TABLE_COLS.service, rowStartY, { width: width * TABLE_COLS.qty, align: 'right' });
  doc.text(money(item.unitPriceCents), PAGE.margin + width * (TABLE_COLS.service + TABLE_COLS.qty), rowStartY, {
    width: width * TABLE_COLS.unit,
    align: 'right',
  });
  doc
    .font('Helvetica-Bold')
    .fillColor(INK)
    .text(money(item.amountCents), PAGE.margin + width * (TABLE_COLS.service + TABLE_COLS.qty + TABLE_COLS.unit), rowStartY, {
      width: width * TABLE_COLS.amount - 8,
      align: 'right',
    });

  doc.y = afterTitleY;

  if (item.description) {
    doc.font('Helvetica').fontSize(8.5).fillColor(MUTED).text(item.description, PAGE.margin, doc.y + 2, { width: serviceWidth, lineGap: 1 });
  }

  doc.y = Math.max(doc.y, rowStartY + 16) + 14;
  doc.moveTo(PAGE.margin, doc.y - 7).lineTo(PAGE.width - PAGE.margin, doc.y - 7).strokeColor(RULE).lineWidth(0.5).stroke();
};

const drawTotals = (doc: PDFKit.PDFDocument, input: CommercialDocumentPdfInput) => {
  const width = PAGE.width - PAGE.margin * 2;
  const labelWidth = width * 0.7;
  const valueWidth = width * 0.3 - 8;

  ensureSpace(doc, 140);
  doc.moveDown(0.5);

  const row = (label: string, value: string, opts: { bold?: boolean; muted?: boolean } = {}) => {
    const y = doc.y;
    doc
      .font(opts.bold ? 'Helvetica-Bold' : 'Helvetica')
      .fontSize(opts.bold ? 11 : 10)
      .fillColor(opts.muted ? MUTED : INK)
      .text(label, PAGE.margin, y, { width: labelWidth, align: 'right' });
    doc
      .font(opts.bold ? 'Helvetica-Bold' : 'Helvetica')
      .fontSize(opts.bold ? 11 : 10)
      .fillColor(INK)
      .text(value, PAGE.margin + labelWidth + 8, y, { width: valueWidth, align: 'right' });
    doc.y = y + (opts.bold ? 20 : 17);
  };

  row('Subtotal:', money(input.subtotalCents));
  if (input.discountCents > 0) row(`${input.discountPercentage}% Discount:`, `(${money(input.discountCents)})`);
  doc.moveTo(PAGE.margin + labelWidth - 100, doc.y).lineTo(PAGE.width - PAGE.margin, doc.y).strokeColor(RULE).lineWidth(0.5).stroke();
  doc.moveDown(0.3);
  row('Total:', money(input.totalCents), { bold: true });

  if (input.collectedLines?.length) {
    doc.moveDown(0.3);
    input.collectedLines.forEach((line) => row(line.label, money(line.amountCents), { muted: true }));
    doc.moveTo(PAGE.margin + labelWidth - 100, doc.y).lineTo(PAGE.width - PAGE.margin, doc.y).strokeColor(RULE).lineWidth(0.5).stroke();
    doc.moveDown(0.3);
    row(`${input.headlineLabel}:`, money(input.amountDueCents ?? input.totalCents), { bold: true });
  }

  doc.moveDown(1);
};

const drawNotesSection = (doc: PDFKit.PDFDocument, title: string, text?: string) => {
  if (!text) return;
  ensureSpace(doc, 60);
  doc.font('Helvetica-Bold').fontSize(10).fillColor(INK).text(title, PAGE.margin, doc.y);
  doc.font('Helvetica').fontSize(9).fillColor(MUTED).text(text, PAGE.margin, doc.y + 4, { width: PAGE.width - PAGE.margin * 2, lineGap: 2 });
  doc.moveDown(1);
};

const drawFooters = (doc: PDFKit.PDFDocument, input: CommercialDocumentPdfInput) => {
  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i += 1) {
    doc.switchToPage(range.start + i);
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor(FAINT)
      .text(
        `Page ${i + 1} of ${range.count} for ${input.kind === 'QUOTATION' ? 'Quotation' : 'Invoice'} #${input.number}`,
        PAGE.margin,
        PAGE.height - PAGE.margin + 10,
        { width: PAGE.width - PAGE.margin * 2, align: 'center' },
      );
  }
};

export const streamCommercialDocumentPdf = (res: Response, input: CommercialDocumentPdfInput): void => {
  const doc = new PDFDocument({ size: 'LETTER', margin: PAGE.margin, bufferPages: true });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${input.number}.pdf"`);
  doc.pipe(res);

  drawHeader(doc, input);
  drawBillToAndMeta(doc, input);
  drawTableHeader(doc);
  input.lineItems.forEach((item) => drawLineItem(doc, item));
  drawTotals(doc, input);
  drawNotesSection(doc, 'Payment Terms', input.paymentTermsText);
  drawNotesSection(doc, 'Timeline', input.timelineText);
  drawNotesSection(doc, 'Notes', input.notesText);

  drawFooters(doc, input);
  doc.end();
};
