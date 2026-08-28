import { CompanyFinancialSettings } from '../models/CompanyFinancialSettings';

export const getSettings = async () => {
  const existing = await CompanyFinancialSettings.findOne().select('+currentCashCents');
  if (existing) {
    if (
      existing.currentCashCents !== undefined &&
      (existing.openingCashBalanceCents === undefined || existing.openingCashBalanceCents === 0)
    ) {
      await CompanyFinancialSettings.updateOne(
        { _id: existing._id },
        {
          $set: { openingCashBalanceCents: existing.currentCashCents },
          $unset: { currentCashCents: '' },
        },
        { runValidators: true },
      );

      const migrated = await CompanyFinancialSettings.findById(existing._id);
      if (migrated) return migrated;
    }

    return existing;
  }

  return CompanyFinancialSettings.create({
    openingCashBalanceCents: 0,
    dataMode: 'DEMO',
    reserveMonths: 3,
    ownerCount: 2,
  });
};
