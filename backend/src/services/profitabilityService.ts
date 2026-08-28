import { Employee } from '../models/Employee';
import { Project } from '../models/Project';
import { ProjectExpense } from '../models/ProjectExpense';
import { AppError } from '../utils/errors';
import { calculateProjectMetrics } from './projectFinancialService';
import { getSettings } from './settingsService';
import { getProjectTrackedMinutesByEmployee } from './timeService';

export interface ProjectTeamMember {
  employeeId: string;
  name: string;
  position: string;
  plannedAllocationPercentage: number;
  trackedMinutes: number;
  actualContributionPercentage: number;
  hourlyCostCents: number;
  laborCostCents: number;
}

const round2 = (value: number): number => Math.round(value * 100) / 100;

/** Rounds to the cent at the total level to avoid compounding per-entry rounding error. */
const laborCostCentsFor = (trackedMinutes: number, monthlySalaryCents: number, standardMonthlyWorkingHours: number): number =>
  Math.round((trackedMinutes * monthlySalaryCents) / (standardMonthlyWorkingHours * 60));

export const getProjectTeamBreakdown = async (
  projectId: string,
): Promise<{ team: ProjectTeamMember[]; totalTrackedMinutes: number; totalLaborCostCents: number }> => {
  const project = await Project.findById(projectId);
  if (!project) throw new AppError('Project not found', 404);

  const [trackedByEmployee, settings] = await Promise.all([
    getProjectTrackedMinutesByEmployee(projectId),
    getSettings(),
  ]);

  const employeeIds = new Set<string>([
    ...project.assignedEmployees.map((assignment) => assignment.employee.toString()),
    ...trackedByEmployee.keys(),
  ]);

  const employees = await Employee.find({ _id: { $in: Array.from(employeeIds) } });
  const employeeById = new Map(employees.map((employee) => [employee._id.toString(), employee]));

  const totalTrackedMinutes = Array.from(trackedByEmployee.values()).reduce((sum, minutes) => sum + minutes, 0);

  const team: ProjectTeamMember[] = Array.from(employeeIds)
    .map((employeeId) => {
      const employee = employeeById.get(employeeId);
      if (!employee) return null;

      const planned = project.assignedEmployees.find((assignment) => assignment.employee.toString() === employeeId);
      const trackedMinutes = trackedByEmployee.get(employeeId) ?? 0;
      const hourlyCostCents = employee.monthlySalaryCents / settings.standardMonthlyWorkingHours;
      const laborCostCents = laborCostCentsFor(trackedMinutes, employee.monthlySalaryCents, settings.standardMonthlyWorkingHours);

      return {
        employeeId,
        name: employee.name,
        position: employee.position,
        plannedAllocationPercentage: planned?.allocationPercentage ?? 0,
        trackedMinutes,
        actualContributionPercentage: totalTrackedMinutes > 0 ? round2((trackedMinutes / totalTrackedMinutes) * 100) : 0,
        hourlyCostCents: round2(hourlyCostCents),
        laborCostCents,
      };
    })
    .filter((member): member is ProjectTeamMember => member !== null)
    .sort((a, b) => b.trackedMinutes - a.trackedMinutes);

  const totalLaborCostCents = team.reduce((sum, member) => sum + member.laborCostCents, 0);

  return { team, totalTrackedMinutes, totalLaborCostCents };
};

export const getProjectProfitability = async (projectId: string) => {
  const project = await Project.findById(projectId);
  if (!project) throw new AppError('Project not found', 404);

  const [{ team, totalTrackedMinutes, totalLaborCostCents }, metrics, directExpenses] = await Promise.all([
    getProjectTeamBreakdown(projectId),
    calculateProjectMetrics(project._id, project.totalFeeCents, project.estimatedRemainingCostCents),
    ProjectExpense.find({ project: projectId }).sort({ date: -1 }),
  ]);

  const directExpensesCents = directExpenses.reduce((sum, expense) => sum + expense.amountCents, 0);
  const projectContributionCents = project.totalFeeCents - totalLaborCostCents - directExpensesCents;
  const contributionMarginPercentage =
    project.totalFeeCents > 0 ? round2((projectContributionCents / project.totalFeeCents) * 100) : 0;

  return {
    feeCents: project.totalFeeCents,
    collectedCents: metrics.totalReceivedCents,
    totalTrackedMinutes,
    totalLaborCostCents,
    directExpensesCents,
    directExpenses,
    projectContributionCents,
    contributionMarginPercentage,
    team,
  };
};

export const getProjectsProfitabilitySummary = async () => {
  const projects = await Project.find({ status: { $ne: 'CANCELLED' } }).sort({ createdAt: -1 });

  return Promise.all(
    projects.map(async (project) => {
      const [{ totalTrackedMinutes, totalLaborCostCents }, directExpenses] = await Promise.all([
        getProjectTeamBreakdown(project._id.toString()),
        ProjectExpense.find({ project: project._id }).select('amountCents'),
      ]);

      const directExpensesCents = directExpenses.reduce((sum, expense) => sum + expense.amountCents, 0);
      const projectContributionCents = project.totalFeeCents - totalLaborCostCents - directExpensesCents;
      const contributionMarginPercentage =
        project.totalFeeCents > 0 ? round2((projectContributionCents / project.totalFeeCents) * 100) : 0;

      return {
        projectId: project._id.toString(),
        name: project.name,
        clientName: project.clientName,
        status: project.status,
        feeCents: project.totalFeeCents,
        totalTrackedMinutes,
        totalLaborCostCents,
        directExpensesCents,
        projectContributionCents,
        contributionMarginPercentage,
      };
    }),
  );
};

export const getEmployeeHourlyCostCents = (monthlySalaryCents: number, standardMonthlyWorkingHours: number): number =>
  round2(monthlySalaryCents / standardMonthlyWorkingHours);
