import { Router } from 'express';
import {
  createProject,
  deleteProject,
  getProject,
  getProjectProfitabilityHandler,
  getProjectTaskPerformanceHandler,
  getProjectTasksHandler,
  getProjectTimeSummary,
  getProjectsProfitabilitySummaryHandler,
  listProjects,
  updateProject,
} from '../controllers/projectController';
import { listProjectPayments } from '../controllers/paymentController';
import { createProjectExpense, deleteProjectExpense, listProjectExpenses } from '../controllers/projectExpenseController';

export const projectRoutes = Router();

projectRoutes.get('/', listProjects);
projectRoutes.post('/', createProject);
projectRoutes.get('/profitability-summary', getProjectsProfitabilitySummaryHandler);
projectRoutes.get('/:id', getProject);
projectRoutes.patch('/:id', updateProject);
projectRoutes.delete('/:id', deleteProject);
projectRoutes.get('/:projectId/payments', listProjectPayments);
projectRoutes.get('/:id/time-summary', getProjectTimeSummary);
projectRoutes.get('/:id/profitability', getProjectProfitabilityHandler);
projectRoutes.get('/:projectId/expenses', listProjectExpenses);
projectRoutes.post('/:projectId/expenses', createProjectExpense);
projectRoutes.delete('/:projectId/expenses/:id', deleteProjectExpense);
projectRoutes.get('/:id/tasks', getProjectTasksHandler);
projectRoutes.get('/:id/task-performance', getProjectTaskPerformanceHandler);
