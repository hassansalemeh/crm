import { EXPENSE_CATEGORIES, EXPENSE_TYPES, Expense } from '../models/Expense';
import { AppError, asyncHandler } from '../utils/errors';
import {
  optionalDate,
  optionalEnum,
  optionalNonNegativeCents,
  requireBoolean,
  requireDate,
  requireEnum,
  requireNonNegativeCents,
  requireObjectId,
  requireString,
} from '../utils/validation';

export const listExpenses = asyncHandler(async (_req, res) => {
  const expenses = await Expense.find().sort({ date: -1, name: 1 });
  res.json({ status: 'success', data: { expenses } });
});

export const createExpense = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const type = requireEnum(body.type, EXPENSE_TYPES, 'type');
  const expense = await Expense.create({
    name: requireString(body.name, 'name'),
    category: requireEnum(body.category, EXPENSE_CATEGORIES, 'category'),
    amountCents: requireNonNegativeCents(body.amountCents, 'amountCents'),
    type,
    date: requireDate(body.date, 'date'),
    isRecurring: body.isRecurring === undefined ? type === 'RECURRING' : requireBoolean(body.isRecurring, 'isRecurring'),
    isActive: body.isActive === undefined ? true : requireBoolean(body.isActive, 'isActive'),
  });

  res.status(201).json({ status: 'success', data: { expense } });
});

export const getExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(requireObjectId(req.params.id));
  if (!expense) throw new AppError('Expense not found', 404);
  res.json({ status: 'success', data: { expense } });
});

export const updateExpense = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const update: Partial<{
    name: string;
    category: string;
    amountCents: number;
    type: string;
    date: Date;
    isRecurring: boolean;
    isActive: boolean;
  }> = {};

  if (body.name !== undefined) update.name = requireString(body.name, 'name');
  const category = optionalEnum(body.category, EXPENSE_CATEGORIES, 'category');
  if (category !== undefined) update.category = category;
  const amount = optionalNonNegativeCents(body.amountCents, 'amountCents');
  if (amount !== undefined) update.amountCents = amount;
  const type = optionalEnum(body.type, EXPENSE_TYPES, 'type');
  if (type !== undefined) update.type = type;
  const date = optionalDate(body.date, 'date');
  if (date !== undefined) update.date = date;
  if (body.isRecurring !== undefined) update.isRecurring = requireBoolean(body.isRecurring, 'isRecurring');
  if (body.isActive !== undefined) update.isActive = requireBoolean(body.isActive, 'isActive');

  const expense = await Expense.findByIdAndUpdate(requireObjectId(req.params.id), update, {
    new: true,
    runValidators: true,
  });
  if (!expense) throw new AppError('Expense not found', 404);

  res.json({ status: 'success', data: { expense } });
});

export const deleteExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findByIdAndUpdate(
    requireObjectId(req.params.id),
    { isActive: false },
    { new: true, runValidators: true },
  );
  if (!expense) throw new AppError('Expense not found', 404);

  res.json({ status: 'success', data: { expense } });
});
