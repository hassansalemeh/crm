import { apiRequest } from "./apiClient";
import type { DashboardSummary } from "@/types/api";

export const dashboardService = {
  getSummary: async () => (await apiRequest<{ summary: DashboardSummary }>("/dashboard/summary")).summary,
};
