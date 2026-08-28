import { Router } from 'express';
import {
  createExpense,
  deleteExpense,
  getExpense,
  listExpenses,
  updateExpense,
} from '../controllers/expenseController';

export const expenseRoutes = Router();

expenseRoutes.get('/', listExpenses);
expenseRoutes.post('/', createExpense);
expenseRoutes.get('/:id', getExpense);
expenseRoutes.patch('/:id', updateExpense);
expenseRoutes.delete('/:id', deleteExpense);
