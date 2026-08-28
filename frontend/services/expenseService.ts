import { apiRequest } from "./apiClient";
import type { Expense } from "@/types/api";

export const expenseService = {
  list: async () => (await apiRequest<{ expenses: Expense[] }>("/expenses")).expenses,
  create: async (input: {
    name: string;
    category: string;
    amountCents: number;
    type: "RECURRING" | "ONE_TIME";
    date: string;
    isRecurring: boolean;
  }) => (await apiRequest<{ expense: Expense }>("/expenses", { method: "POST", body: JSON.stringify(input) })).expense,
};
