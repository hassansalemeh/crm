import { Router } from 'express';
import { getCompanySettings, updateCompanySettings } from '../controllers/settingsController';

export const settingsRoutes = Router();

settingsRoutes.get('/', getCompanySettings);
settingsRoutes.patch('/', updateCompanySettings);
