import type { AuthRequest } from '../middleware/auth';
import * as timeService from '../services/timeService';
import { AppError, asyncHandler } from '../utils/errors';
import { optionalDate, optionalObjectId, optionalString, requireDate, requireObjectId } from '../utils/validation';

const employeeIdOf = (req: AuthRequest): string => {
  if (!req.authUser?.employeeId) throw new AppError('No employee profile is linked to this account', 403);
  return req.authUser.employeeId;
};

export const startTimer = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  const employeeId = employeeIdOf(authReq);
  const body = req.body as Record<string, unknown>;

  const entry = await timeService.startTimer(
    employeeId,
    {
      project: optionalObjectId(body.project, 'project'),
      task: optionalObjectId(body.task, 'task'),
      description: optionalString(body.description),
      note: optionalString(body.note),
    },
    authReq.authUser!.id,
  );

  res.status(201).json({ status: 'success', data: { entry } });
});

export const stopTimer = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  const employeeId = employeeIdOf(authReq);
  const body = req.body as Record<string, unknown>;

  const entry = await timeService.stopTimer(employeeId, {
    description: optionalString(body.description),
    note: optionalString(body.note),
  });

  res.json({ status: 'success', data: { entry } });
});

export const addManualEntry = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  const employeeId = employeeIdOf(authReq);
  const body = req.body as Record<string, unknown>;

  const entry = await timeService.addManualEntry(
    employeeId,
    {
      project: optionalObjectId(body.project, 'project'),
      task: optionalObjectId(body.task, 'task'),
      startedAt: requireDate(body.startedAt, 'startedAt'),
      endedAt: requireDate(body.endedAt, 'endedAt'),
      description: optionalString(body.description),
      note: optionalString(body.note),
    },
    authReq.authUser!.id,
  );

  res.status(201).json({ status: 'success', data: { entry } });
});

export const updateManualEntry = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  const employeeId = employeeIdOf(authReq);
  const body = req.body as Record<string, unknown>;

  const entry = await timeService.updateManualEntry(employeeId, requireObjectId(req.params.id), {
    project: optionalObjectId(body.project, 'project'),
    task: optionalObjectId(body.task, 'task'),
    startedAt: optionalDate(body.startedAt, 'startedAt'),
    endedAt: optionalDate(body.endedAt, 'endedAt'),
    description: optionalString(body.description),
    note: optionalString(body.note),
  });

  res.json({ status: 'success', data: { entry } });
});

export const deleteManualEntry = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  const employeeId = employeeIdOf(authReq);
  await timeService.deleteManualEntry(employeeId, requireObjectId(req.params.id));
  res.json({ status: 'success', data: null });
});

export const getMyActiveTimer = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  const employeeId = employeeIdOf(authReq);
  const entry = await timeService.getActiveTimer(employeeId);
  res.json({ status: 'success', data: { entry } });
});

export const getMyToday = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  const employeeId = employeeIdOf(authReq);
  const today = await timeService.getMyToday(employeeId);
  res.json({ status: 'success', data: today });
});

export const getMyHistory = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  const employeeId = employeeIdOf(authReq);
  const query = req.query as Record<string, string | undefined>;
  const range = (query.range as timeService.HistoryRange | undefined) ?? 'today';
  const { from, to } = timeService.resolveHistoryRange(range, query.from, query.to);
  const entries = await timeService.listEntriesForEmployee(employeeId, from, to);
  res.json({ status: 'success', data: { entries } });
});

export const getMyProjects = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  const employeeId = employeeIdOf(authReq);
  const projects = await timeService.getMyProjects(employeeId);
  res.json({ status: 'success', data: { projects } });
});

export const getMyProjectSummary = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  const employeeId = employeeIdOf(authReq);
  const query = req.query as Record<string, string | undefined>;
  const range = (query.range as timeService.HistoryRange | undefined) ?? 'month';
  const { from, to } = timeService.resolveHistoryRange(range, query.from, query.to);
  const projects = await timeService.getMyProjectSummary(employeeId, from, to);
  res.json({ status: 'success', data: { projects } });
});

export const getMyTaskSummary = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  const employeeId = employeeIdOf(authReq);
  const query = req.query as Record<string, string | undefined>;
  const range = (query.range as timeService.HistoryRange | undefined) ?? 'month';
  const { from, to } = timeService.resolveHistoryRange(range, query.from, query.to);
  const tasks = await timeService.getMyTaskSummary(employeeId, from, to);
  res.json({ status: 'success', data: { tasks } });
});

export const listAllEntries = asyncHandler(async (req, res) => {
  const query = req.query as Record<string, string | undefined>;
  const entries = await timeService.listAllEntries({
    employee: query.employee,
    project: query.project,
    from: query.from ? new Date(query.from) : undefined,
    to: query.to ? new Date(query.to) : undefined,
  });

  res.json({ status: 'success', data: { entries } });
});
