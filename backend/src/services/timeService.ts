import { Types } from 'mongoose';
import { Project, type ProjectStatus } from '../models/Project';
import { Task } from '../models/Task';
import { TimeEntry, type TimeEntryDocument } from '../models/TimeEntry';
import { AppError } from '../utils/errors';
import { markTaskInProgressIfTodo } from './taskService';

export const WORKABLE_PROJECT_STATUSES: ProjectStatus[] = ['PLANNED', 'IN_PROGRESS'];

const DAY_MS = 24 * 60 * 60 * 1000;

const startOfDay = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const startOfWeek = (date: Date): Date => {
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day; // week starts on Monday
  return startOfDay(new Date(date.getFullYear(), date.getMonth(), date.getDate() + diff));
};

const startOfMonth = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), 1);

const now = (): Date => new Date();

/** Elapsed time must be strictly positive; sub-minute durations round up to 1 rather than erroring
 *  so a quick timer click-through doesn't dead-end the employee with a validation failure. */
const computeDurationMinutes = (startedAt: Date, endedAt: Date): number => {
  const elapsedMs = endedAt.getTime() - startedAt.getTime();
  if (elapsedMs <= 0) throw new AppError('endedAt must be after startedAt');
  return Math.max(1, Math.round(elapsedMs / 60000));
};

const assertProjectIsWorkableForEmployee = async (projectId: string, employeeId: string) => {
  const project = await Project.findById(projectId);
  if (!project) throw new AppError('Project not found', 404);

  const isAssigned = project.assignedEmployees.some((assignment) => assignment.employee.toString() === employeeId);
  if (!isAssigned) throw new AppError('You are not assigned to this project', 403);

  if (!WORKABLE_PROJECT_STATUSES.includes(project.status)) {
    throw new AppError(`This project is not open for time tracking (status: ${project.status})`);
  }

  return project;
};

/**
 * The project is always derived server-side from the task (never trusted from the client).
 * Verifies the task belongs to the employee and its project is still workable.
 */
const resolveProjectAndTask = async (
  employeeId: string,
  input: { project?: string; task?: string },
): Promise<{ projectId: string; taskId?: string }> => {
  if (input.task) {
    const task = await Task.findById(input.task);
    if (!task) throw new AppError('Task not found', 404);
    if (task.assignedEmployee.toString() !== employeeId) throw new AppError('This task is not assigned to you', 403);

    const projectId = task.project.toString();
    await assertProjectIsWorkableForEmployee(projectId, employeeId);
    return { projectId, taskId: task._id.toString() };
  }

  if (input.project) {
    await assertProjectIsWorkableForEmployee(input.project, employeeId);
    return { projectId: input.project };
  }

  throw new AppError('project or task is required');
};

export const getActiveTimer = (employeeId: string) =>
  TimeEntry.findOne({ employee: employeeId, endedAt: { $exists: false } })
    .populate('project', 'name clientName')
    .populate('task', 'title priority dueDate');

export const startTimer = async (
  employeeId: string,
  input: { project?: string; task?: string; description?: string; note?: string },
  createdBy: string,
): Promise<TimeEntryDocument> => {
  const existingActive = await getActiveTimer(employeeId);
  if (existingActive) throw new AppError('An active timer is already running. Stop it before starting another.', 409);

  const { projectId, taskId } = await resolveProjectAndTask(employeeId, input);

  const entry = await TimeEntry.create({
    employee: employeeId,
    project: projectId,
    task: taskId,
    startedAt: now(),
    description: input.description,
    note: input.note,
    source: 'TIMER',
    createdBy,
  });

  if (taskId) await markTaskInProgressIfTodo(taskId);

  return entry;
};

export const stopTimer = async (
  employeeId: string,
  input: { description?: string; note?: string } = {},
): Promise<TimeEntryDocument> => {
  const active = await TimeEntry.findOne({ employee: employeeId, endedAt: { $exists: false } });
  if (!active) throw new AppError('No active timer is running', 404);

  const endedAt = now();
  active.endedAt = endedAt;
  active.durationMinutes = computeDurationMinutes(active.startedAt, endedAt);
  if (input.description !== undefined) active.description = input.description;
  if (input.note !== undefined) active.note = input.note;

  await active.save();
  return active;
};

export const addManualEntry = async (
  employeeId: string,
  input: { project?: string; task?: string; startedAt: Date; endedAt: Date; description?: string; note?: string },
  createdBy: string,
): Promise<TimeEntryDocument> => {
  if (input.endedAt.getTime() <= input.startedAt.getTime()) {
    throw new AppError('endedAt must be after startedAt');
  }

  const { projectId, taskId } = await resolveProjectAndTask(employeeId, input);

  return TimeEntry.create({
    employee: employeeId,
    project: projectId,
    task: taskId,
    startedAt: input.startedAt,
    endedAt: input.endedAt,
    durationMinutes: computeDurationMinutes(input.startedAt, input.endedAt),
    description: input.description,
    note: input.note,
    source: 'MANUAL',
    createdBy,
  });
};

const MANUAL_EDIT_WINDOW_MS = 48 * 60 * 60 * 1000;

const getOwnedManualEntry = async (employeeId: string, entryId: string): Promise<TimeEntryDocument> => {
  const entry = await TimeEntry.findOne({ _id: entryId, employee: employeeId });
  if (!entry) throw new AppError('Time entry not found', 404);
  if (entry.source !== 'MANUAL') throw new AppError('Only manually added entries can be edited or deleted', 403);

  const createdAt = (entry as unknown as { createdAt: Date }).createdAt;
  if (Date.now() - createdAt.getTime() > MANUAL_EDIT_WINDOW_MS) {
    throw new AppError('This entry can no longer be edited (edit window has passed)', 403);
  }

  return entry;
};

export const updateManualEntry = async (
  employeeId: string,
  entryId: string,
  input: Partial<{ project: string; task: string; startedAt: Date; endedAt: Date; description?: string; note?: string }>,
): Promise<TimeEntryDocument> => {
  const entry = await getOwnedManualEntry(employeeId, entryId);

  if (input.project !== undefined || input.task !== undefined) {
    const { projectId, taskId } = await resolveProjectAndTask(employeeId, { project: input.project, task: input.task });
    entry.project = new Types.ObjectId(projectId);
    entry.task = taskId ? new Types.ObjectId(taskId) : undefined;
  }

  const startedAt = input.startedAt ?? entry.startedAt;
  const endedAt = input.endedAt ?? entry.endedAt!;
  entry.durationMinutes = computeDurationMinutes(startedAt, endedAt);
  entry.startedAt = startedAt;
  entry.endedAt = endedAt;

  if (input.description !== undefined) entry.description = input.description;
  if (input.note !== undefined) entry.note = input.note;

  await entry.save();
  return entry;
};

export const deleteManualEntry = async (employeeId: string, entryId: string): Promise<void> => {
  const entry = await getOwnedManualEntry(employeeId, entryId);
  await entry.deleteOne();
};

export const getMyProjects = async (employeeId: string) =>
  Project.find({
    status: { $in: WORKABLE_PROJECT_STATUSES },
    assignedEmployees: { $elemMatch: { employee: employeeId } },
  })
    .select('name clientName status')
    .sort({ name: 1 });

export const listEntriesForEmployee = (employeeId: string, from?: Date, to?: Date) => {
  const match: Record<string, unknown> = { employee: employeeId };
  if (from || to) {
    match.startedAt = {
      ...(from ? { $gte: from } : {}),
      ...(to ? { $lte: to } : {}),
    };
  }

  return TimeEntry.find(match).populate('project', 'name clientName').populate('task', 'title').sort({ startedAt: -1 });
};

export const getMyToday = async (employeeId: string) => {
  const from = startOfDay(now());
  const entries = await listEntriesForEmployee(employeeId, from);
  const totalMinutes = entries.reduce(
    (sum, entry) => sum + (entry.durationMinutes ?? Math.round((now().getTime() - entry.startedAt.getTime()) / 60000)),
    0,
  );

  return { entries, totalMinutes };
};

export type HistoryRange = 'today' | 'week' | 'month' | 'quarter' | 'custom';

export const resolveHistoryRange = (
  range: HistoryRange,
  customFrom?: string,
  customTo?: string,
): { from?: Date; to?: Date } => {
  const today = now();

  switch (range) {
    case 'today':
      return { from: startOfDay(today) };
    case 'week':
      return { from: startOfWeek(today) };
    case 'month':
      return { from: startOfMonth(today) };
    case 'quarter':
      return { from: new Date(today.getFullYear(), today.getMonth() - 3, today.getDate()) };
    case 'custom':
      return {
        from: customFrom ? new Date(customFrom) : undefined,
        to: customTo ? new Date(new Date(customTo).getTime() + DAY_MS - 1) : undefined,
      };
    default:
      return {};
  }
};

export const listAllEntries = (filters: { employee?: string; project?: string; from?: Date; to?: Date }) => {
  const match: Record<string, unknown> = {};
  if (filters.employee) match.employee = filters.employee;
  if (filters.project) match.project = filters.project;
  if (filters.from || filters.to) {
    match.startedAt = {
      ...(filters.from ? { $gte: filters.from } : {}),
      ...(filters.to ? { $lte: filters.to } : {}),
    };
  }

  return TimeEntry.find(match)
    .populate('employee', 'name position')
    .populate('project', 'name clientName')
    .populate('task', 'title')
    .sort({ startedAt: -1 });
};

export const getMyProjectSummary = async (employeeId: string, from?: Date, to?: Date) => {
  const match: Record<string, unknown> = { employee: new Types.ObjectId(employeeId), durationMinutes: { $exists: true } };
  if (from || to) {
    match.startedAt = { ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) };
  }

  const rows = await TimeEntry.aggregate<{ _id: Types.ObjectId; totalMinutes: number }>([
    { $match: match },
    { $group: { _id: '$project', totalMinutes: { $sum: '$durationMinutes' } } },
    { $sort: { totalMinutes: -1 } },
  ]);

  const projects = await Project.find({ _id: { $in: rows.map((row) => row._id) } }).select('name clientName');
  const projectById = new Map(projects.map((project) => [project._id.toString(), project]));
  const totalMinutes = rows.reduce((sum, row) => sum + row.totalMinutes, 0);

  return rows.map((row) => {
    const project = projectById.get(row._id.toString());
    return {
      projectId: row._id.toString(),
      projectName: project?.name ?? 'Unknown project',
      totalMinutes: row.totalMinutes,
      percentage: totalMinutes > 0 ? Math.round((row.totalMinutes / totalMinutes) * 1000) / 10 : 0,
    };
  });
};

export const getMyTaskSummary = async (employeeId: string, from?: Date, to?: Date) => {
  const match: Record<string, unknown> = {
    employee: new Types.ObjectId(employeeId),
    task: { $exists: true },
    durationMinutes: { $exists: true },
  };
  if (from || to) {
    match.startedAt = { ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) };
  }

  const rows = await TimeEntry.aggregate<{ _id: Types.ObjectId; totalMinutes: number }>([
    { $match: match },
    { $group: { _id: '$task', totalMinutes: { $sum: '$durationMinutes' } } },
  ]);

  const tasks = await Task.find({ _id: { $in: rows.map((row) => row._id) } }).select('title estimatedMinutes status');
  const taskById = new Map(tasks.map((task) => [task._id.toString(), task]));

  return rows.map((row) => {
    const task = taskById.get(row._id.toString());
    return {
      taskId: row._id.toString(),
      title: task?.title ?? 'Unknown task',
      status: task?.status,
      estimatedMinutes: task?.estimatedMinutes,
      actualMinutes: row.totalMinutes,
    };
  });
};

export const getProjectTrackedMinutesByEmployee = async (
  projectId: Types.ObjectId | string,
): Promise<Map<string, number>> => {
  const rows = await TimeEntry.aggregate<{ _id: Types.ObjectId; totalMinutes: number }>([
    { $match: { project: new Types.ObjectId(projectId), durationMinutes: { $exists: true } } },
    { $group: { _id: '$employee', totalMinutes: { $sum: '$durationMinutes' } } },
  ]);

  return new Map(rows.map((row) => [row._id.toString(), row.totalMinutes]));
};
