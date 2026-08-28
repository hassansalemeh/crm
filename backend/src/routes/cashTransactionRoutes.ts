import { Router } from 'express';
import { listCashHistory } from '../controllers/cashTransactionController';

export const cashTransactionRoutes = Router();

cashTransactionRoutes.get('/', listCashHistory);
