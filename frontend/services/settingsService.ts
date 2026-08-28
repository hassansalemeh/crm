import { apiRequest } from "./apiClient";
import type { CompanySettings } from "@/types/api";

export const settingsService = {
  get: async () => (await apiRequest<{ settings: CompanySettings }>("/settings")).settings,
  update: async (
    input: Partial<
      Pick<CompanySettings, "openingCashBalanceCents" | "reserveMonths" | "ownerCount" | "standardMonthlyWorkingHours">
    >,
  ) =>
    (await apiRequest<{ settings: CompanySettings }>("/settings", { method: "PATCH", body: JSON.stringify(input) }))
      .settings,
};
