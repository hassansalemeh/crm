import { Payment } from '../models/Payment';
import { Project } from '../models/Project';
import { calculateMonthlyOverhead } from './overheadService';
import { getSettings } from './settingsService';
import { getCommittedProjectCosts, OPEN_PROJECT_STATUSES } from './projectFinancialService';
import { getCashLedgerSummary, listCashTransactions } from './cashLedgerService';
import { getTaskSummary } from './taskService';

const DAY_MS = 24 * 60 * 60 * 1000;

const startOfDay = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const endOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);

const addDays = (date: Date, days: number): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

const startOfMonth = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), 1);

const endOfMonth = (date: Date): Date => new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);

const addMonths = (date: Date, months: number): Date => new Date(date.getFullYear(), date.getMonth() + months, 1);

const daysInMonth = (date: Date): number => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();

const maxDate = (left: Date, right: Date): Date => (left.getTime() > right.getTime() ? left : right);

const minDate = (left: Date, right: Date): Date => (left.getTime() < right.getTime() ? left : right);

const inclusiveCalendarDays = (from: Date, to: Date): number => {
  const fromDay = startOfDay(from).getTime();
  const toDay = startOfDay(to).getTime();
  return Math.max(0, Math.floor((toDay - fromDay) / DAY_MS) + 1);
};

const getRollingForecastPeriods = (from: Date, to: Date) => {
  const periods: Array<{ monthStart: Date; from: Date; to: Date }> = [];
  let monthStart = startOfMonth(from);

  while (monthStart.getTime() <= to.getTime()) {
    periods.push({
      monthStart,
      from: maxDate(from, monthStart),
      to: minDate(to, endOfMonth(monthStart)),
    });
    monthStart = addMonths(monthStart, 1);
  }

  return periods;
};

const toDateKey = (date: Date): string => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

const sumExpectedPayments = async (from: Date, to: Date): Promise<number> => {
  const payments = await Payment.find({
    status: 'EXPECTED',
    dueDate: { $gte: from, $lte: to },
  })
    .select('amountCents')
    .lean();

  return payments.reduce((sum, payment) => sum + payment.amountCents, 0);
};

export const getDashboardSummary = async () => {
  const today = startOfDay(new Date());
  const next30Days = endOfDay(addDays(today, 29));
  const next90Days = endOfDay(addDays(today, 89));

  const [settings, cashLedger, overhead, activeProjects, expectedPaymentsNext30DaysCents, expectedPaymentsNext90DaysCents] =
    await Promise.all([
      getSettings(),
      getCashLedgerSummary(),
      calculateMonthlyOverhead(),
      Project.countDocuments({ status: { $in: OPEN_PROJECT_STATUSES } }),
      sumExpectedPayments(today, next30Days),
      sumExpectedPayments(today, next90Days),
    ]);

  const forecast = await Promise.all(
    getRollingForecastPeriods(today, next90Days).map(async ({ monthStart, from, to }) => {
      const expectedCollectionsCents = await sumExpectedPayments(from, to);
      const coveredDays = inclusiveCalendarDays(from, to);
      const operatingExpensesCents = Math.round(
        (overhead.monthlyOverheadCents * coveredDays) / daysInMonth(monthStart),
      );
      const netMovementCents = expectedCollectionsCents - operatingExpensesCents;

      return {
        month: monthStart.toLocaleString('en-US', { month: 'long', year: 'numeric' }),
        periodStart: toDateKey(from),
        periodEnd: toDateKey(to),
        coveredDays,
        expectedCollectionsCents,
        operatingExpensesCents,
        netMovementCents,
        status: expectedCollectionsCents >= operatingExpensesCents ? 'HEALTHY' : 'AT_RISK',
      };
    }),
  );

  const committedProjectCostsCents = await getCommittedProjectCosts();
  const operatingReserveCents = overhead.monthlyOverheadCents * settings.reserveMonths;
  const forecastOperatingExpensesCents = forecast.reduce(
    (sum, period) => sum + period.operatingExpensesCents,
    0,
  );
  const expected90DayNetCashCents = expectedPaymentsNext90DaysCents - forecastOperatingExpensesCents;
  const projectedCashCents = cashLedger.currentCashCents + expected90DayNetCashCents;
  const protectedMoneyCents = operatingReserveCents + committedProjectCostsCents;
  const safeOwnerDistributionCents = Math.max(0, projectedCashCents - protectedMoneyCents);
  const ownerCount = Math.max(1, settings.ownerCount);
  const safeDistributionPerOwnerCents = Math.floor(safeOwnerDistributionCents / ownerCount);
  const [overduePayments, cashTransactions, taskSummary] = await Promise.all([
    Payment.find({ status: 'OVERDUE' }).populate('project', 'name clientName').lean(),
    listCashTransactions(10),
    getTaskSummary(),
  ]);

  return {
    openingCashBalanceCents: cashLedger.openingCashBalanceCents,
    totalCashInflowsCents: cashLedger.totalInflowsCents,
    totalCashOutflowsCents: cashLedger.totalOutflowsCents,
    currentCashCents: cashLedger.currentCashCents,
    dataMode: settings.dataMode,
    reserveMonths: settings.reserveMonths,
    ownerCount,
    activeProjects,
    monthlyPayrollCents: overhead.payrollCents,
    monthlyRecurringExpensesCents: overhead.recurringExpensesCents,
    monthlyOverheadCents: overhead.monthlyOverheadCents,
    expectedPaymentsNext30DaysCents,
    expectedPaymentsNext90DaysCents,
    expected90DayCollectionsCents: expectedPaymentsNext90DaysCents,
    forecastStartDate: toDateKey(today),
    forecastEndDate: toDateKey(next90Days),
    forecastExpenseAssumption:
      'Current cash is the opening cash balance plus actual cash transactions. Because the MVP does not track actual payment events for recurring bills yet, forecast operating expenses remain separate and are accrued evenly by calendar day over the rolling forecast window.',
    forecastOperatingExpensesCents,
    expected90DayNetCashCents,
    projectedCashCents,
    operatingReserveCents,
    committedProjectCostsCents,
    protectedMoneyCents,
    safeOwnerDistributionCents,
    safeDistributionPerOwnerCents,
    forecast,
    overduePayments,
    cashTransactions,
    taskSummary,
  };
};
