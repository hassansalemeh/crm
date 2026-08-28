import { Router } from 'express';
import { requireEmployeeProfile, requireManagement } from '../middleware/auth';
import {
  createTask,
  deleteTask,
  getMyTaskAnalytics,
  getMyTasks,
  getTask,
  getTaskSummary,
  listTasks,
  updateTask,
  updateTaskStatus,
} from '../controllers/taskController';

export const taskRoutes = Router();

// Self-service — the employee's own tasks.
taskRoutes.get('/me', requireEmployeeProfile, getMyTasks);
taskRoutes.get('/me/analytics', requireEmployeeProfile, getMyTaskAnalytics);

// Management.
taskRoutes.get('/summary', requireManagement, getTaskSummary);
taskRoutes.get('/', requireManagement, listTasks);
taskRoutes.post('/', requireManagement, createTask);
taskRoutes.get('/:id', requireManagement, getTask);
taskRoutes.patch('/:id', requireManagement, updateTask);
taskRoutes.delete('/:id', requireManagement, deleteTask);

// Shared — an employee may move their own task TODO/IN_PROGRESS/COMPLETED; management may set any status.
// Ownership and the CANCELLED restriction are enforced in the controller/service.
taskRoutes.patch('/:id/status', updateTaskStatus);
