import { PROJECT_STATUSES, Project, type IProjectAssignment } from '../models/Project';
import { AppError, asyncHandler } from '../utils/errors';
import {
  optionalDate,
  optionalEnum,
  optionalNonNegativeCents,
  optionalNonNegativeInteger,
  optionalPercentage,
  optionalString,
  requireEnum,
  requireNonNegativeCents,
  requireObjectId,
  requireString,
} from '../utils/validation';
import { calculateProjectMetrics, serializeProjectWithMetrics } from '../services/projectFinancialService';
import { getProjectProfitability, getProjectTeamBreakdown, getProjectsProfitabilitySummary } from '../services/profitabilityService';
import { getProjectTaskPerformance, getProjectTasks } from '../services/taskService';

const parseAssignments = (value: unknown): IProjectAssignment[] => {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new AppError('assignedEmployees must be an array');

  const seenEmployeeIds = new Set<string>();

  return value.map((item) => {
    if (!item || typeof item !== 'object') throw new AppError('Each assignment must be an object');
    const record = item as Record<string, unknown>;
    const employee = requireObjectId(record.employee, 'employee');
    if (seenEmployeeIds.has(employee)) throw new AppError('The same employee cannot be assigned twice to one project');
    seenEmployeeIds.add(employee);
    const allocation = optionalPercentage(record.allocationPercentage, 'allocationPercentage');
    if (allocation === undefined) throw new AppError('allocationPercentage is required');

    return {
      employee,
      allocationPercentage: allocation,
    } as unknown as IProjectAssignment;
  });
};

export const listProjects = asyncHandler(async (_req, res) => {
  const projects = await Project.find()
    .populate('assignedEmployees.employee', 'name position monthlySalaryCents isActive')
    .sort({ createdAt: -1 });

  const data = await Promise.all(
    projects.map(async (project) => serializeProjectWithMetrics(project.toObject({ flattenObjectIds: false }))),
  );

  res.json({ status: 'success', data: { projects: data } });
});

export const createProject = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const duration = optionalNonNegativeInteger(body.estimatedDurationWeeks, 'estimatedDurationWeeks');
  if (duration === undefined) throw new AppError('estimatedDurationWeeks is required');

  const project = await Project.create({
    name: requireString(body.name, 'name'),
    clientName: requireString(body.clientName, 'clientName'),
    description: optionalString(body.description),
    totalFeeCents: requireNonNegativeCents(body.totalFeeCents, 'totalFeeCents'),
    status: body.status === undefined ? 'PLANNED' : requireEnum(body.status, PROJECT_STATUSES, 'status'),
    startDate: optionalDate(body.startDate, 'startDate'),
    expectedEndDate: optionalDate(body.expectedEndDate, 'expectedEndDate'),
    actualEndDate: optionalDate(body.actualEndDate, 'actualEndDate'),
    estimatedDurationWeeks: duration,
    estimatedRemainingCostCents: requireNonNegativeCents(
      body.estimatedRemainingCostCents,
      'estimatedRemainingCostCents',
    ),
    assignedEmployees: parseAssignments(body.assignedEmployees),
  });

  res.status(201).json({ status: 'success', data: { project } });
});

export const getProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(requireObjectId(req.params.id)).populate(
    'assignedEmployees.employee',
    'name position monthlySalaryCents isActive',
  );
  if (!project) throw new AppError('Project not found', 404);

  const data = await serializeProjectWithMetrics(project.toObject({ flattenObjectIds: false }));
  res.json({ status: 'success', data: { project: data } });
});

export const updateProject = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const update: Record<string, unknown> = {};

  if (body.name !== undefined) update.name = requireString(body.name, 'name');
  if (body.clientName !== undefined) update.clientName = requireString(body.clientName, 'clientName');
  if (body.description !== undefined) update.description = optionalString(body.description);
  const totalFee = optionalNonNegativeCents(body.totalFeeCents, 'totalFeeCents');
  if (totalFee !== undefined) update.totalFeeCents = totalFee;
  const status = optionalEnum(body.status, PROJECT_STATUSES, 'status');
  if (status !== undefined) update.status = status;
  const startDate = optionalDate(body.startDate, 'startDate');
  if (startDate !== undefined) update.startDate = startDate;
  const expectedEndDate = optionalDate(body.expectedEndDate, 'expectedEndDate');
  if (expectedEndDate !== undefined) update.expectedEndDate = expectedEndDate;
  const actualEndDate = optionalDate(body.actualEndDate, 'actualEndDate');
  if (actualEndDate !== undefined) update.actualEndDate = actualEndDate;
  const duration = optionalNonNegativeInteger(body.estimatedDurationWeeks, 'estimatedDurationWeeks');
  if (duration !== undefined) update.estimatedDurationWeeks = duration;
  const remainingCost = optionalNonNegativeCents(body.estimatedRemainingCostCents, 'estimatedRemainingCostCents');
  if (remainingCost !== undefined) update.estimatedRemainingCostCents = remainingCost;
  if (body.assignedEmployees !== undefined) update.assignedEmployees = parseAssignments(body.assignedEmployees);

  const project = await Project.findByIdAndUpdate(requireObjectId(req.params.id), update, {
    new: true,
    runValidators: true,
  });
  if (!project) throw new AppError('Project not found', 404);

  const metrics = await calculateProjectMetrics(project._id, project.totalFeeCents, project.estimatedRemainingCostCents);
  res.json({ status: 'success', data: { project, metrics } });
});

export const getProjectTimeSummary = asyncHandler(async (req, res) => {
  const summary = await getProjectTeamBreakdown(requireObjectId(req.params.id));
  res.json({ status: 'success', data: summary });
});

export const getProjectProfitabilityHandler = asyncHandler(async (req, res) => {
  const profitability = await getProjectProfitability(requireObjectId(req.params.id));
  res.json({ status: 'success', data: profitability });
});

export const getProjectsProfitabilitySummaryHandler = asyncHandler(async (_req, res) => {
  const summary = await getProjectsProfitabilitySummary();
  res.json({ status: 'success', data: { projects: summary } });
});

export const getProjectTasksHandler = asyncHandler(async (req, res) => {
  const tasks = await getProjectTasks(requireObjectId(req.params.id));
  res.json({ status: 'success', data: { tasks } });
});

export const getProjectTaskPerformanceHandler = asyncHandler(async (req, res) => {
  const performance = await getProjectTaskPerformance(requireObjectId(req.params.id));
  res.json({ status: 'success', data: { tasks: performance } });
});

export const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findByIdAndUpdate(
    requireObjectId(req.params.id),
    { status: 'CANCELLED' },
    { new: true, runValidators: true },
  );
  if (!project) throw new AppError('Project not found', 404);

  res.json({ status: 'success', data: { project } });
});
