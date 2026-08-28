import { Router } from 'express';
import { requireEmployeeProfile, requireManagement } from '../middleware/auth';
import {
  addManualEntry,
  deleteManualEntry,
  getMyActiveTimer,
  getMyHistory,
  getMyProjectSummary,
  getMyProjects,
  getMyTaskSummary,
  getMyToday,
  listAllEntries,
  startTimer,
  stopTimer,
  updateManualEntry,
} from '../controllers/timeController';

export const timeRoutes = Router();

// Self-service — any authenticated user with a linked employee profile.
timeRoutes.post('/start', requireEmployeeProfile, startTimer);
timeRoutes.post('/stop', requireEmployeeProfile, stopTimer);
timeRoutes.post('/manual', requireEmployeeProfile, addManualEntry);
timeRoutes.patch('/manual/:id', requireEmployeeProfile, updateManualEntry);
timeRoutes.delete('/manual/:id', requireEmployeeProfile, deleteManualEntry);
timeRoutes.get('/me/active', requireEmployeeProfile, getMyActiveTimer);
timeRoutes.get('/me/today', requireEmployeeProfile, getMyToday);
timeRoutes.get('/me/history', requireEmployeeProfile, getMyHistory);
timeRoutes.get('/me/projects', requireEmployeeProfile, getMyProjects);
timeRoutes.get('/me/project-summary', requireEmployeeProfile, getMyProjectSummary);
timeRoutes.get('/me/task-summary', requireEmployeeProfile, getMyTaskSummary);

// Management — audit all employee time entries.
timeRoutes.get('/', requireManagement, listAllEntries);
