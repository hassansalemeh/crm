import { Employee } from '../models/Employee';
import { Expense } from '../models/Expense';

interface SumResult {
  totalCents: number;
}

export interface MonthlyOverheadBreakdown {
  payrollCents: number;
  recurringExpensesCents: number;
  monthlyOverheadCents: number;
}

const sumField = async (
  model: typeof Employee | typeof Expense,
  match: Record<string, unknown>,
  fieldName: string,
): Promise<number> => {
  const [result] = await model.aggregate<SumResult>([
    { $match: match },
    { $group: { _id: null, totalCents: { $sum: `$${fieldName}` } } },
  ]);

  return result?.totalCents ?? 0;
};

export const calculateMonthlyOverhead = async (): Promise<MonthlyOverheadBreakdown> => {
  const payrollCents = await sumField(Employee, { isActive: true }, 'monthlySalaryCents');
  const recurringExpensesCents = await sumField(
    Expense,
    { isActive: true, isRecurring: true, type: 'RECURRING', category: { $ne: 'SALARY' } },
    'amountCents',
  );

  return {
    payrollCents,
    recurringExpensesCents,
    monthlyOverheadCents: payrollCents + recurringExpensesCents,
  };
};
