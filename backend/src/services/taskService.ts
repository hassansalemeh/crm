import { Types } from 'mongoose';
import { Task, TASK_STATUSES, type TaskDocument, type TaskPriority, type TaskStatus } from '../models/Task';
import { TimeEntry } from '../models/TimeEntry';
import { Project } from '../models/Project';
import { AppError } from '../utils/errors';

const startOfDay = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const startOfWeek = (date: Date): Date => {
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  return startOfDay(new Date(date.getFullYear(), date.getMonth(), date.getDate() + diff));
};

const endOfWeek = (date: Date): Date => new Date(startOfWeek(date).getTime() + 7 * 24 * 60 * 60 * 1000 - 1);

const ACTIVE_STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS'];

export interface TaskFilters {
  project?: string;
  assignedEmployee?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  overdue?: boolean;
  dueFrom?: Date;
  dueTo?: Date;
}

const buildMatch = (filters: TaskFilters): Record<string, unknown> => {
  const match: Record<string, unknown> = {};
  if (filters.project) match.project = filters.project;
  if (filters.assignedEmployee) match.assignedEmployee = filters.assignedEmployee;
  if (filters.priority) match.priority = filters.priority;

  if (filters.overdue) {
    match.dueDate = { $lt: startOfDay(new Date()) };
    match.status = { $nin: ['COMPLETED', 'CANCELLED'] };
  } else {
    if (filters.status) match.status = filters.status;
    if (filters.dueFrom || filters.dueTo) {
      match.dueDate = {
        ...(filters.dueFrom ? { $gte: filters.dueFrom } : {}),
        ...(filters.dueTo ? { $lte: filters.dueTo } : {}),
      };
    }
  }

  return match;
};

export const listTasks = (filters: TaskFilters) =>
  Task.find(buildMatch(filters))
    .populate('assignedEmployee', 'name position')
    .populate('project', 'name clientName status')
    .sort({ dueDate: 1 });

export const getTask = async (id: string): Promise<TaskDocument> => {
  const task = await Task.findById(id);
  if (!task) throw new AppError('Task not found', 404);
  return task;
};

const assertEmployeeAssignedToProject = async (projectId: string, employeeId: string) => {
  const project = await Project.findById(projectId);
  if (!project) throw new AppError('Project not found', 404);
  const isAssigned = project.assignedEmployees.some((assignment) => assignment.employee.toString() === employeeId);
  if (!isAssigned) {
    throw new AppError('The assigned employee must already be assigned to this project. Update the project team first.');
  }
};

export const createTask = async (
  input: {
    project: string;
    assignedEmployee: string;
    title: string;
    description?: string;
    startDate?: Date;
    dueDate: Date;
    priority: TaskPriority;
    estimatedMinutes?: number;
  },
  createdBy: string,
): Promise<TaskDocument> => {
  await assertEmployeeAssignedToProject(input.project, input.assignedEmployee);

  return Task.create({
    project: input.project,
    assignedEmployee: input.assignedEmployee,
    title: input.title,
    description: input.description,
    startDate: input.startDate,
    dueDate: input.dueDate,
    priority: input.priority,
    estimatedMinutes: input.estimatedMinutes,
    status: 'TODO',
    createdBy,
  });
};

export const updateTask = async (
  id: string,
  update: Partial<{
    project: string;
    assignedEmployee: string;
    title: string;
    description?: string;
    startDate?: Date;
    dueDate: Date;
    priority: TaskPriority;
    status: TaskStatus;
    estimatedMinutes?: number;
  }>,
): Promise<TaskDocument> => {
  const task = await getTask(id);
  const projectId = update.project ?? task.project.toString();
  const employeeId = update.assignedEmployee ?? task.assignedEmployee.toString();
  if (update.project !== undefined || update.assignedEmployee !== undefined) {
    await assertEmployeeAssignedToProject(projectId, employeeId);
  }

  // Only copy fields the caller actually supplied — Object.assign would otherwise
  // overwrite untouched required fields (project, dueDate, ...) with `undefined`.
  for (const [key, value] of Object.entries(update)) {
    if (value !== undefined) (task as unknown as Record<string, unknown>)[key] = value;
  }

  await task.save();
  return task;
};

export const deleteTask = async (id: string): Promise<void> => {
  const task = await Task.findByIdAndDelete(id);
  if (!task) throw new AppError('Task not found', 404);
};

export const setTaskStatusAsEmployee = async (taskId: string, employeeId: string, status: TaskStatus): Promise<TaskDocument> => {
  const task = await getTask(taskId);
  if (task.assignedEmployee.toString() !== employeeId) {
    throw new AppError('You can only update your own tasks', 403);
  }
  if (status === 'CANCELLED') {
    throw new AppError('Only management can cancel a task', 403);
  }
  if (!TASK_STATUSES.includes(status)) throw new AppError('Invalid status');

  task.status = status;
  await task.save();
  return task;
};

export const markTaskInProgressIfTodo = async (taskId: string): Promise<void> => {
  await Task.updateOne({ _id: taskId, status: 'TODO' }, { status: 'IN_PROGRESS' });
};

export const listMyActiveTasks = (employeeId: string) =>
  Task.find({ assignedEmployee: employeeId, status: { $in: ACTIVE_STATUSES } })
    .populate('project', 'name clientName')
    .sort({ dueDate: 1 });

export const getMyTaskAnalytics = async (employeeId: string) => {
  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const [inProgress, overdue, completedThisMonth] = await Promise.all([
    Task.countDocuments({ assignedEmployee: employeeId, status: 'IN_PROGRESS' }),
    Task.countDocuments({ assignedEmployee: employeeId, status: { $nin: ['COMPLETED', 'CANCELLED'] }, dueDate: { $lt: startOfDay(today) } }),
    Task.countDocuments({ assignedEmployee: employeeId, status: 'COMPLETED', updatedAt: { $gte: monthStart } }),
  ]);

  return { tasksInProgress: inProgress, tasksOverdue: overdue, tasksCompletedThisMonth: completedThisMonth };
};

export const getTaskSummary = async () => {
  const today = new Date();
  const todayStart = startOfDay(today);
  const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000 - 1);
  const weekStart = startOfWeek(today);
  const weekEnd = endOfWeek(today);

  const [active, dueToday, overdue, completedThisWeek] = await Promise.all([
    Task.countDocuments({ status: { $in: ACTIVE_STATUSES } }),
    Task.countDocuments({ status: { $nin: ['COMPLETED', 'CANCELLED'] }, dueDate: { $gte: todayStart, $lte: todayEnd } }),
    Task.countDocuments({ status: { $nin: ['COMPLETED', 'CANCELLED'] }, dueDate: { $lt: todayStart } }),
    Task.countDocuments({ status: 'COMPLETED', updatedAt: { $gte: weekStart, $lte: weekEnd } }),
  ]);

  return { active, dueToday, overdue, completedThisWeek };
};

export const getProjectTasks = (projectId: string) =>
  Task.find({ project: projectId }).populate('assignedEmployee', 'name position').sort({ dueDate: 1 });

export const getProjectTaskPerformance = async (projectId: string) => {
  const tasks = await Task.find({ project: projectId }).populate('assignedEmployee', 'name');

  const trackedByTask = await TimeEntry.aggregate<{ _id: Types.ObjectId; totalMinutes: number }>([
    { $match: { project: new Types.ObjectId(projectId), task: { $exists: true }, durationMinutes: { $exists: true } } },
    { $group: { _id: '$task', totalMinutes: { $sum: '$durationMinutes' } } },
  ]);
  const trackedByTaskId = new Map(trackedByTask.map((row) => [row._id.toString(), row.totalMinutes]));

  return tasks.map((task) => {
    const actualMinutes = trackedByTaskId.get(task._id.toString()) ?? 0;
    const estimatedMinutes = task.estimatedMinutes;
    const varianceMinutes = estimatedMinutes !== undefined ? actualMinutes - estimatedMinutes : undefined;
    const variancePercentage =
      estimatedMinutes !== undefined && estimatedMinutes > 0
        ? Math.round((varianceMinutes! / estimatedMinutes) * 1000) / 10
        : undefined;

    return {
      taskId: task._id.toString(),
      title: task.title,
      assignedEmployeeName: task.assignedEmployee && typeof task.assignedEmployee === 'object' && 'name' in task.assignedEmployee
        ? (task.assignedEmployee as unknown as { name: string }).name
        : undefined,
      status: task.status,
      estimatedMinutes,
      actualMinutes,
      varianceMinutes,
      variancePercentage,
    };
  });
};
