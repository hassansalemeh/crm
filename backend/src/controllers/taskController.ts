import type { AuthRequest } from '../middleware/auth';
import { TASK_PRIORITIES, TASK_STATUSES } from '../models/Task';
import * as taskService from '../services/taskService';
import { AppError, asyncHandler } from '../utils/errors';
import {
  optionalDate,
  optionalEnum,
  optionalNonNegativeInteger,
  optionalObjectId,
  optionalString,
  requireDate,
  requireEnum,
  requireObjectId,
  requireString,
} from '../utils/validation';

const employeeIdOf = (req: AuthRequest): string => {
  if (!req.authUser?.employeeId) throw new AppError('No employee profile is linked to this account', 403);
  return req.authUser.employeeId;
};

export const listTasks = asyncHandler(async (req, res) => {
  const query = req.query as Record<string, string | undefined>;
  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000 - 1);

  const quick = query.quick;
  const overdue = quick === 'overdue' || query.overdue === 'true';
  const dueFrom = quick === 'today' ? todayStart : optionalDate(query.dueFrom, 'dueFrom');
  const dueTo = quick === 'today' ? todayEnd : optionalDate(query.dueTo, 'dueTo');

  const tasks = await taskService.listTasks({
    project: optionalObjectId(query.project, 'project'),
    assignedEmployee: optionalObjectId(query.employee, 'employee'),
    status: quick === 'in-progress' ? 'IN_PROGRESS' : quick === 'completed' ? 'COMPLETED' : optionalEnum(query.status, TASK_STATUSES, 'status'),
    priority: optionalEnum(query.priority, TASK_PRIORITIES, 'priority'),
    overdue,
    dueFrom,
    dueTo,
  });

  res.json({ status: 'success', data: { tasks } });
});

export const getTaskSummary = asyncHandler(async (_req, res) => {
  const summary = await taskService.getTaskSummary();
  res.json({ status: 'success', data: summary });
});

export const getTask = asyncHandler(async (req, res) => {
  const task = await taskService.getTask(requireObjectId(req.params.id));
  res.json({ status: 'success', data: { task } });
});

export const createTask = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  const body = req.body as Record<string, unknown>;

  const task = await taskService.createTask(
    {
      project: requireObjectId(body.project, 'project'),
      assignedEmployee: requireObjectId(body.assignedEmployee, 'assignedEmployee'),
      title: requireString(body.title, 'title'),
      description: optionalString(body.description),
      startDate: optionalDate(body.startDate, 'startDate'),
      dueDate: requireDate(body.dueDate, 'dueDate'),
      priority: body.priority === undefined ? 'NORMAL' : requireEnum(body.priority, TASK_PRIORITIES, 'priority'),
      estimatedMinutes: optionalNonNegativeInteger(body.estimatedMinutes, 'estimatedMinutes'),
    },
    authReq.authUser!.id,
  );

  res.status(201).json({ status: 'success', data: { task } });
});

export const updateTask = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;

  const task = await taskService.updateTask(requireObjectId(req.params.id), {
    project: optionalObjectId(body.project, 'project'),
    assignedEmployee: optionalObjectId(body.assignedEmployee, 'assignedEmployee'),
    title: body.title !== undefined ? requireString(body.title, 'title') : undefined,
    description: optionalString(body.description),
    startDate: optionalDate(body.startDate, 'startDate'),
    dueDate: optionalDate(body.dueDate, 'dueDate'),
    priority: optionalEnum(body.priority, TASK_PRIORITIES, 'priority'),
    status: optionalEnum(body.status, TASK_STATUSES, 'status'),
    estimatedMinutes: optionalNonNegativeInteger(body.estimatedMinutes, 'estimatedMinutes'),
  });

  res.json({ status: 'success', data: { task } });
});

export const deleteTask = asyncHandler(async (req, res) => {
  await taskService.deleteTask(requireObjectId(req.params.id));
  res.json({ status: 'success', data: null });
});

export const updateTaskStatus = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  const body = req.body as Record<string, unknown>;
  const status = requireEnum(body.status, TASK_STATUSES, 'status');
  const taskId = requireObjectId(req.params.id);

  const task =
    authReq.authUser!.role === 'EMPLOYEE'
      ? await taskService.setTaskStatusAsEmployee(taskId, employeeIdOf(authReq), status)
      : await taskService.updateTask(taskId, { status });

  res.json({ status: 'success', data: { task } });
});

export const getMyTasks = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  const tasks = await taskService.listMyActiveTasks(employeeIdOf(authReq));
  res.json({ status: 'success', data: { tasks } });
});

export const getMyTaskAnalytics = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  const analytics = await taskService.getMyTaskAnalytics(employeeIdOf(authReq));
  res.json({ status: 'success', data: analytics });
});
