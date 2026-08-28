import { apiRequest } from "./apiClient";
import type { ProjectExpense } from "@/types/api";

export const projectExpenseService = {
  list: async (projectId: string) =>
    (await apiRequest<{ expenses: ProjectExpense[] }>(`/projects/${projectId}/expenses`)).expenses,
  create: async (
    projectId: string,
    input: { name: string; category: ProjectExpense["category"]; amountCents: number; date: string; description?: string },
  ) =>
    (
      await apiRequest<{ expense: ProjectExpense }>(`/projects/${projectId}/expenses`, {
        method: "POST",
        body: JSON.stringify(input),
      })
    ).expense,
  remove: (projectId: string, id: string) =>
    apiRequest<{ expense: ProjectExpense }>(`/projects/${projectId}/expenses/${id}`, { method: "DELETE" }),
};
