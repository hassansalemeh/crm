import { Router } from 'express';
import {
  convertEstimateToInvoice,
  createEstimate,
  getEstimate,
  getEstimatePdf,
  listEstimates,
  setEstimateStatus,
  updateEstimate,
} from '../controllers/estimateController';

export const estimateRoutes = Router();

estimateRoutes.get('/', listEstimates);
estimateRoutes.post('/', createEstimate);
estimateRoutes.get('/:id', getEstimate);
estimateRoutes.patch('/:id', updateEstimate);
estimateRoutes.patch('/:id/status', setEstimateStatus);
estimateRoutes.post('/:id/convert', convertEstimateToInvoice);
estimateRoutes.get('/:id/pdf', getEstimatePdf);
