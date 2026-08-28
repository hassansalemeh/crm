import { Types } from 'mongoose';
import { CashTransaction } from '../models/CashTransaction';
import { CompanyFinancialSettings } from '../models/CompanyFinancialSettings';
import { Employee } from '../models/Employee';
import { EXPENSE_CATEGORIES, Expense } from '../models/Expense';
import { PAYMENT_STATUSES, Payment } from '../models/Payment';
import { PROJECT_STATUSES, Project } from '../models/Project';
import { createClientPaymentInflow } from '../services/cashLedgerService';
import { clearDemoBusinessData, getSetupReview } from '../services/setupService';
import { AppError, asyncHandler } from '../utils/errors';
import {
  optionalDate,
  requireBoolean,
  requireDate,
  requireEnum,
  requireNonNegativeCents,
  requireObjectId,
  requireString,
} from '../utils/validation';

const getSetupSettings = async () => {
  const settings = await CompanyFinancialSettings.findOne();
  if (!settings) throw new AppError('Clear demo data before setup', 409);
  if (settings.dataMode === 'REAL') throw new AppError('Application is already using real data', 409);
  if (!settings.setupDataClearedAt) throw new AppError('Clear demo data before entering real company data', 409);
  return settings;
};

export const clearDemoData = asyncHandler(async (_req, res) => {
  const existing = await CompanyFinancialSettings.findOne();
  if (existing?.dataMode === 'REAL') throw new AppError('Real data mode is active. Demo cleanup is disabled.', 409);

  const settings = await clearDemoBusinessData();
  res.json({ status: 'success', data: { settings } });
});

export const saveOpeningBalance = asyncHandler(async (req, res) => {
  const settings = await getSetupSettings();
  const body = req.body as Record<string, unknown>;

  settings.openingCashBalanceCents = requireNonNegativeCents(body.openingCashBalanceCents, 'openingCashBalanceCents');
  settings.openingBalanceDate = requireDate(body.openingBalanceDate, 'openingBalanceDate');
  settings.reserveMonths = Number(body.reserveMonths);
  settings.ownerCount = Number(body.ownerCount);

  if (!Number.isInteger(settings.ownerCount) || settings.ownerCount < 1) throw new AppError('ownerCount must be at least 1');
  if (settings.reserveMonths < 0) throw new AppError('reserveMonths must be non-negative');

  await settings.save();
  res.json({ status: 'success', data: { settings } });
});

export const addSetupEmployee = asyncHandler(async (req, res) => {
  await getSetupSettings();
  const body = req.body as Record<string, unknown>;
  const employee = await Employee.create({
    name: requireString(body.name, 'name'),
    position: requireString(body.position, 'position'),
    monthlySalaryCents: requireNonNegativeCents(body.monthlySalaryCents, 'monthlySalaryCents'),
    isActive: body.isActive === undefined ? true : requireBoolean(body.isActive, 'isActive'),
  });

  res.status(201).json({ status: 'success', data: { employee } });
});

export const addSetupExpense = asyncHandler(async (req, res) => {
  await getSetupSettings();
  const body = req.body as Record<string, unknown>;
  const expense = await Expense.create({
    name: requireString(body.name, 'name'),
    category: requireEnum(body.category, EXPENSE_CATEGORIES, 'category'),
    amountCents: requireNonNegativeCents(body.amountCents, 'amountCents'),
    type: 'RECURRING',
    date: new Date(),
    isRecurring: true,
    isActive: true,
  });

  res.status(201).json({ status: 'success', data: { expense } });
});

export const addSetupProject = asyncHandler(async (req, res) => {
  await getSetupSettings();
  const body = req.body as Record<string, unknown>;
  const assignments = Array.isArray(body.assignedEmployees) ? body.assignedEmployees : [];
  const seenEmployeeIds = new Set<string>();

  const project = await Project.create({
    name: requireString(body.name, 'name'),
    clientName: requireString(body.clientName, 'clientName'),
    totalFeeCents: requireNonNegativeCents(body.totalFeeCents, 'totalFeeCents'),
    status: requireEnum(body.status, PROJECT_STATUSES, 'status'),
    startDate: optionalDate(body.startDate, 'startDate'),
    expectedEndDate: optionalDate(body.expectedEndDate, 'expectedEndDate'),
    estimatedDurationWeeks: Number(body.estimatedDurationWeeks ?? 0),
    estimatedRemainingCostCents: requireNonNegativeCents(
      body.estimatedRemainingCostCents,
      'estimatedRemainingCostCents',
    ),
    assignedEmployees: assignments.map((item) => {
      const record = item as Record<string, unknown>;
      const employee = requireObjectId(record.employee, 'employee');
      if (seenEmployeeIds.has(employee)) throw new AppError('The same employee cannot be assigned twice to one project');
      seenEmployeeIds.add(employee);
      const allocationPercentage = Number(record.allocationPercentage);
      if (allocationPercentage < 0 || allocationPercentage > 100) {
        throw new AppError('allocationPercentage must be between 0 and 100');
      }
      return {
        employee: new Types.ObjectId(employee),
        allocationPercentage,
      };
    }),
  });

  res.status(201).json({ status: 'success', data: { project } });
});

export const addSetupPayment = asyncHandler(async (req, res) => {
  const settings = await getSetupSettings();
  const body = req.body as Record<string, unknown>;
  const status = requireEnum(body.status, PAYMENT_STATUSES, 'status');
  const receivedBeforeOpeningBalanceDate =
    body.receivedBeforeOpeningBalanceDate === undefined
      ? false
      : requireBoolean(body.receivedBeforeOpeningBalanceDate, 'receivedBeforeOpeningBalanceDate');
  const receivedDate = optionalDate(body.receivedDate, 'receivedDate');

  if (status === 'RECEIVED' && !receivedDate) throw new AppError('receivedDate is required for received payments');
  if (receivedBeforeOpeningBalanceDate && status !== 'RECEIVED') {
    throw new AppError('Only received payments can be marked as received before opening balance date');
  }
  if (!settings.openingBalanceDate) throw new AppError('Opening balance date must be set before entering payments');
  if (status === 'RECEIVED' && !receivedBeforeOpeningBalanceDate && receivedDate && receivedDate < settings.openingBalanceDate) {
    throw new AppError('Payments received before the opening balance date must be marked historical');
  }

  const payment = await Payment.create({
    project: requireObjectId(body.project, 'project'),
    name: requireString(body.name, 'name'),
    amountCents: requireNonNegativeCents(body.amountCents, 'amountCents'),
    dueDate: requireDate(body.dueDate, 'dueDate'),
    status,
    receivedDate,
    receivedBeforeOpeningBalanceDate,
  });

  let cashTransaction = null;
  if (status === 'RECEIVED' && !receivedBeforeOpeningBalanceDate) {
    cashTransaction = await createClientPaymentInflow(payment);
  }

  res.status(201).json({ status: 'success', data: { payment, cashTransaction } });
});

export const reviewSetup = asyncHandler(async (_req, res) => {
  await getSetupSettings();
  const review = await getSetupReview();
  res.json({ status: 'success', data: { review } });
});

export const startUsingRealData = asyncHandler(async (_req, res) => {
  const settings = await getSetupSettings();
  settings.dataMode = 'REAL';
  settings.setupCompletedAt = new Date();
  await settings.save();

  res.json({ status: 'success', data: { settings } });
});
