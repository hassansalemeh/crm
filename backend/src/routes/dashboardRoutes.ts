import { Router } from 'express';
import { dashboardSummary } from '../controllers/dashboardController';

export const dashboardRoutes = Router();

dashboardRoutes.get('/summary', dashboardSummary);
