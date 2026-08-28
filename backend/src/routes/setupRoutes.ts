import { Router } from 'express';
import {
  addSetupEmployee,
  addSetupExpense,
  addSetupPayment,
  addSetupProject,
  clearDemoData,
  reviewSetup,
  saveOpeningBalance,
  startUsingRealData,
} from '../controllers/setupController';

export const setupRoutes = Router();

setupRoutes.post('/clear-demo-data', clearDemoData);
setupRoutes.post('/opening-balance', saveOpeningBalance);
setupRoutes.post('/employees', addSetupEmployee);
setupRoutes.post('/expenses', addSetupExpense);
setupRoutes.post('/projects', addSetupProject);
setupRoutes.post('/payments', addSetupPayment);
setupRoutes.get('/review', reviewSetup);
setupRoutes.post('/start-real', startUsingRealData);
