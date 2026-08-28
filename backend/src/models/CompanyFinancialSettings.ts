import { Schema, model, type HydratedDocument } from 'mongoose';

export const DATA_MODES = ['DEMO', 'REAL'] as const;
export type DataMode = (typeof DATA_MODES)[number];

export interface ICompanyFinancialSettings {
  openingCashBalanceCents: number;
  currentCashCents?: number;
  openingBalanceDate?: Date;
  reserveMonths: number;
  ownerCount: number;
  standardMonthlyWorkingHours: number;
  dataMode: DataMode;
  setupDataClearedAt?: Date;
  setupCompletedAt?: Date;
}

export type CompanyFinancialSettingsDocument = HydratedDocument<ICompanyFinancialSettings>;

const companyFinancialSettingsSchema = new Schema<ICompanyFinancialSettings>(
  {
    openingCashBalanceCents: { type: Number, required: true, min: 0, default: 0, validate: Number.isInteger },
    currentCashCents: { type: Number, required: false, min: 0, validate: Number.isInteger, select: false },
    openingBalanceDate: Date,
    reserveMonths: { type: Number, required: true, min: 0, default: 3 },
    ownerCount: { type: Number, required: true, min: 1, default: 2, validate: Number.isInteger },
    standardMonthlyWorkingHours: { type: Number, required: true, min: 1, default: 160, validate: Number.isInteger },
    dataMode: { type: String, enum: DATA_MODES, required: true, default: 'DEMO' },
    setupDataClearedAt: Date,
    setupCompletedAt: Date,
  },
  { timestamps: true },
);

export const CompanyFinancialSettings = model<ICompanyFinancialSettings>(
  'CompanyFinancialSettings',
  companyFinancialSettingsSchema,
);
