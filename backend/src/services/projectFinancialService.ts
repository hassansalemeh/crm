import { Types } from 'mongoose';
import { Payment } from '../models/Payment';
import { Project, type IProject, type ProjectStatus } from '../models/Project';

export interface ProjectFinancialMetrics {
  totalFeeCents: number;
  totalReceivedCents: number;
  remainingClientBalanceCents: number;
  paymentProgressPercentage: number;
  estimatedRemainingCostCents: number;
}

export const OPEN_PROJECT_STATUSES: ProjectStatus[] = [
  'WAITING_PAYMENT',
  'PLANNED',
  'IN_PROGRESS',
  'ON_HOLD',
];

export const calculateProjectMetrics = async (
  projectId: Types.ObjectId | string,
  totalFeeCents: number,
  estimatedRemainingCostCents: number,
): Promise<ProjectFinancialMetrics> => {
  const payments = await Payment.find({ project: projectId, status: 'RECEIVED' }).select('amountCents').lean();
  const totalReceivedCents = payments.reduce((sum, payment) => sum + payment.amountCents, 0);
  const remainingClientBalanceCents = Math.max(0, totalFeeCents - totalReceivedCents);
  const paymentProgressPercentage =
    totalFeeCents > 0 ? Math.round((totalReceivedCents / totalFeeCents) * 10000) / 100 : 0;

  return {
    totalFeeCents,
    totalReceivedCents,
    remainingClientBalanceCents,
    paymentProgressPercentage,
    estimatedRemainingCostCents,
  };
};

export const getCommittedProjectCosts = async (): Promise<number> => {
  const [result] = await Project.aggregate<{ totalCents: number }>([
    { $match: { status: { $in: OPEN_PROJECT_STATUSES } } },
    { $group: { _id: null, totalCents: { $sum: '$estimatedRemainingCostCents' } } },
  ]);

  return result?.totalCents ?? 0;
};

export const serializeProjectWithMetrics = async (project: IProject & { _id: Types.ObjectId }) => {
  const metrics = await calculateProjectMetrics(project._id, project.totalFeeCents, project.estimatedRemainingCostCents);
  const payments = await Payment.find({ project: project._id }).sort({ dueDate: 1 }).lean();

  return {
    ...project,
    id: project._id.toString(),
    metrics,
    payments,
    waitingForFirstPayment: project.status === 'WAITING_PAYMENT' && metrics.totalReceivedCents === 0,
  };
};
