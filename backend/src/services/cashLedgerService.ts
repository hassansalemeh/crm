import { Types } from 'mongoose';
import { CashTransaction } from '../models/CashTransaction';
import { type PaymentDocument } from '../models/Payment';
import { getSettings } from './settingsService';

interface CashSumResult {
  _id: 'INFLOW' | 'OUTFLOW';
  totalCents: number;
}

export const getCashLedgerSummary = async () => {
  const settings = await getSettings();
  const totals = await CashTransaction.aggregate<CashSumResult>([
    { $group: { _id: '$type', totalCents: { $sum: '$amountCents' } } },
  ]);

  const totalInflowsCents = totals.find((item) => item._id === 'INFLOW')?.totalCents ?? 0;
  const totalOutflowsCents = totals.find((item) => item._id === 'OUTFLOW')?.totalCents ?? 0;

  return {
    openingCashBalanceCents: settings.openingCashBalanceCents,
    totalInflowsCents,
    totalOutflowsCents,
    currentCashCents: settings.openingCashBalanceCents + totalInflowsCents - totalOutflowsCents,
  };
};

export const createClientPaymentInflow = async (payment: PaymentDocument) =>
  CashTransaction.findOneAndUpdate(
    { paymentId: payment._id },
    {
      $setOnInsert: {
        type: 'INFLOW',
        category: 'CLIENT_PAYMENT',
        amountCents: payment.amountCents,
        date: payment.receivedDate ?? new Date(),
        description: `Client payment received: ${payment.name}`,
        paymentId: payment._id,
        projectId: payment.project instanceof Types.ObjectId ? payment.project : new Types.ObjectId(payment.project),
      },
    },
    { returnDocument: 'after', upsert: true, runValidators: true },
  );

export const listCashTransactions = async (limit = 25) =>
  CashTransaction.find()
    .populate('projectId', 'name clientName')
    .populate('paymentId', 'name amountCents status dueDate receivedDate')
    .populate('expenseId', 'name amountCents category')
    .sort({ date: -1, createdAt: -1 })
    .limit(limit)
    .lean();
