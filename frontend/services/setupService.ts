import { apiRequest } from "./apiClient";
import type { CompanySettings, Employee, Expense, Payment, Project, SetupReview } from "@/types/api";

export const setupService = {
  clearDemoData: async () =>
    (await apiRequest<{ settings: CompanySettings }>("/setup/clear-demo-data", { method: "POST" })).settings,
  saveOpeningBalance: async (input: {
    openingCashBalanceCents: number;
    openingBalanceDate: string;
    reserveMonths: number;
    ownerCount: number;
  }) =>
    (await apiRequest<{ settings: CompanySettings }>("/setup/opening-balance", {
      method: "POST",
      body: JSON.stringify(input),
    })).settings,
  addEmployee: async (input: { name: string; position: string; monthlySalaryCents: number; isActive: boolean }) =>
    (await apiRequest<{ employee: Employee }>("/setup/employees", {
      method: "POST",
      body: JSON.stringify(input),
    })).employee,
  addExpense: async (input: { name: string; category: string; amountCents: number }) =>
    (await apiRequest<{ expense: Expense }>("/setup/expenses", { method: "POST", body: JSON.stringify(input) }))
      .expense,
  addProject: async (input: {
    name: string;
    clientName: string;
    totalFeeCents: number;
    status: string;
    startDate?: string;
    expectedEndDate?: string;
    estimatedRemainingCostCents: number;
    assignedEmployees: Array<{ employee: string; allocationPercentage: number }>;
  }) =>
    (await apiRequest<{ project: Project }>("/setup/projects", { method: "POST", body: JSON.stringify(input) }))
      .project,
  addPayment: async (input: {
    project: string;
    name: string;
    amountCents: number;
    dueDate: string;
    status: string;
    receivedDate?: string;
    receivedBeforeOpeningBalanceDate: boolean;
  }) =>
    (await apiRequest<{ payment: Payment }>("/setup/payments", { method: "POST", body: JSON.stringify(input) }))
      .payment,
  review: async () => (await apiRequest<{ review: SetupReview }>("/setup/review")).review,
  startReal: async () =>
    (await apiRequest<{ settings: CompanySettings }>("/setup/start-real", { method: "POST" })).settings,
};
