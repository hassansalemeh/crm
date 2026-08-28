import { asyncHandler } from '../utils/errors';
import { getDashboardSummary } from '../services/dashboardService';

export const dashboardSummary = asyncHandler(async (_req, res) => {
  const summary = await getDashboardSummary();
  res.json({ status: 'success', data: { summary } });
});
