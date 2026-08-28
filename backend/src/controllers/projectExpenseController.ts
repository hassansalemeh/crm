import { PROJECT_EXPENSE_CATEGORIES, ProjectExpense } from '../models/ProjectExpense';
import { AppError, asyncHandler } from '../utils/errors';
import { optionalString, requireDate, requireEnum, requireNonNegativeCents, requireObjectId, requireString } from '../utils/validation';

export const listProjectExpenses = asyncHandler(async (req, res) => {
  const expenses = await ProjectExpense.find({ project: requireObjectId(req.params.projectId, 'projectId') }).sort({
    date: -1,
  });
  res.json({ status: 'success', data: { expenses } });
});

export const createProjectExpense = asyncHandler(async (req, res) => {
  const projectId = requireObjectId(req.params.projectId, 'projectId');
  const body = req.body as Record<string, unknown>;

  const expense = await ProjectExpense.create({
    project: projectId,
    name: requireString(body.name, 'name'),
    category: requireEnum(body.category, PROJECT_EXPENSE_CATEGORIES, 'category'),
    amountCents: requireNonNegativeCents(body.amountCents, 'amountCents'),
    date: requireDate(body.date, 'date'),
    description: optionalString(body.description),
  });

  res.status(201).json({ status: 'success', data: { expense } });
});

export const deleteProjectExpense = asyncHandler(async (req, res) => {
  const expense = await ProjectExpense.findOneAndDelete({
    _id: requireObjectId(req.params.id),
    project: requireObjectId(req.params.projectId, 'projectId'),
  });
  if (!expense) throw new AppError('Project expense not found', 404);

  res.json({ status: 'success', data: { expense } });
});
