import { Router } from 'express';
import {
  createPayment,
  getPayment,
  listPayments,
  markPaymentReceived,
  updatePayment,
} from '../controllers/paymentController';

export const paymentRoutes = Router();

paymentRoutes.get('/', listPayments);
paymentRoutes.post('/', createPayment);
paymentRoutes.get('/:id', getPayment);
paymentRoutes.patch('/:id', updatePayment);
paymentRoutes.patch('/:id/receive', markPaymentReceived);
