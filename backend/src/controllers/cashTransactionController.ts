import { asyncHandler } from '../utils/errors';
import { listCashTransactions } from '../services/cashLedgerService';

export const listCashHistory = asyncHandler(async (_req, res) => {
  const cashTransactions = await listCashTransactions(50);
  res.json({ status: 'success', data: { cashTransactions } });
});
