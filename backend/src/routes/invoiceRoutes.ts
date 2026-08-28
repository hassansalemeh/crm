import { Router } from 'express';
import {
  addPaymentMilestones,
  getInvoice,
  getInvoicePdf,
  listInvoicePayments,
  listInvoices,
  setInvoiceStatus,
} from '../controllers/invoiceController';

export const invoiceRoutes = Router();

invoiceRoutes.get('/', listInvoices);
invoiceRoutes.get('/:id', getInvoice);
invoiceRoutes.patch('/:id/status', setInvoiceStatus);
invoiceRoutes.get('/:id/payments', listInvoicePayments);
invoiceRoutes.post('/:id/payments', addPaymentMilestones);
invoiceRoutes.get('/:id/pdf', getInvoicePdf);
