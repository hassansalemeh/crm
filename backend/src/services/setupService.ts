import { CashTransaction } from '../models/CashTransaction';
import { CompanyFinancialSettings } from '../models/CompanyFinancialSettings';
import { Employee } from '../models/Employee';
import { Expense } from '../models/Expense';
import { Payment } from '../models/Payment';
import { Project } from '../models/Project';
import { calculateMonthlyOverhead } from './overheadService';
import { getCommittedProjectCosts } from './projectFinancialService';

export const clearDemoBusinessData = async () => {
  await Promise.all([
    Project.deleteMany({}),
    Payment.deleteMany({}),
    Employee.deleteMany({}),
    Expense.deleteMany({}),
    CashTransaction.deleteMany({}),
    CompanyFinancialSettings.deleteMany({}),
  ]);

  return CompanyFinancialSettings.create({
    openingCashBalanceCents: 0,
    reserveMonths: 3,
    ownerCount: 2,
    dataMode: 'DEMO',
    setupDataClearedAt: new Date(),
  });
};

export const getSetupReview = async () => {
  const settings = await CompanyFinancialSettings.findOne();
  const overhead = await calculateMonthlyOverhead();
  const activeProjects = await Project.countDocuments({
    status: { $in: ['WAITING_PAYMENT', 'PLANNED', 'IN_PROGRESS', 'ON_HOLD'] },
  });
  const collectedPayments = await Payment.aggregate<{ totalCents: number }>([
    { $match: { status: 'RECEIVED' } },
    { $group: { _id: null, totalCents: { $sum: '$amountCents' } } },
  ]);
  const expectedPayments = await Payment.aggregate<{ totalCents: number }>([
    { $match: { status: 'EXPECTED' } },
    { $group: { _id: null, totalCents: { $sum: '$amountCents' } } },
  ]);
  const overduePayments = await Payment.aggregate<{ totalCents: number }>([
    { $match: { status: 'OVERDUE' } },
    { $group: { _id: null, totalCents: { $sum: '$amountCents' } } },
  ]);
  const committedProjectCostsCents = await getCommittedProjectCosts();
  const operatingReserveCents = overhead.monthlyOverheadCents * (settings?.reserveMonths ?? 3);

  return {
    openingCashBalanceCents: settings?.openingCashBalanceCents ?? 0,
    openingBalanceDate: settings?.openingBalanceDate,
    reserveMonths: settings?.reserveMonths ?? 3,
    ownerCount: settings?.ownerCount ?? 2,
    payrollCents: overhead.payrollCents,
    recurringOverheadCents: overhead.recurringExpensesCents,
    monthlyOverheadCents: overhead.monthlyOverheadCents,
    activeProjects,
    collectedPaymentsCents: collectedPayments[0]?.totalCents ?? 0,
    expectedPaymentsCents: expectedPayments[0]?.totalCents ?? 0,
    overduePaymentsCents: overduePayments[0]?.totalCents ?? 0,
    operatingReserveCents,
    committedProjectCostsCents,
  };
};
