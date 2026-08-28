import { CompanyFinancialSettings } from '../models/CompanyFinancialSettings';
import { asyncHandler } from '../utils/errors';
import { optionalNonNegativeCents, optionalNonNegativeInteger } from '../utils/validation';
import { getSettings } from '../services/settingsService';

export const getCompanySettings = asyncHandler(async (_req, res) => {
  const settings = await getSettings();
  res.json({ status: 'success', data: { settings } });
});

export const updateCompanySettings = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const update: Record<string, unknown> = {};
  const openingCashBalance = optionalNonNegativeCents(
    body.openingCashBalanceCents ?? body.currentCashCents,
    'openingCashBalanceCents',
  );
  if (openingCashBalance !== undefined) update.openingCashBalanceCents = openingCashBalance;
  const reserveMonths = optionalNonNegativeInteger(body.reserveMonths, 'reserveMonths');
  if (reserveMonths !== undefined) update.reserveMonths = reserveMonths;
  const ownerCount = optionalNonNegativeInteger(body.ownerCount, 'ownerCount');
  if (ownerCount !== undefined) update.ownerCount = Math.max(1, ownerCount);
  const standardMonthlyWorkingHours = optionalNonNegativeInteger(
    body.standardMonthlyWorkingHours,
    'standardMonthlyWorkingHours',
  );
  if (standardMonthlyWorkingHours !== undefined) update.standardMonthlyWorkingHours = Math.max(1, standardMonthlyWorkingHours);

  const existing = await getSettings();
  const settings = await CompanyFinancialSettings.findByIdAndUpdate(existing._id, update, {
    new: true,
    runValidators: true,
  });

  res.json({ status: 'success', data: { settings } });
});
