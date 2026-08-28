import { apiRequest } from "./apiClient";
import type { Employee } from "@/types/api";

export const employeeService = {
  list: async () => (await apiRequest<{ employees: Employee[] }>("/employees")).employees,
  create: async (input: { name: string; position: string; monthlySalaryCents: number }) =>
    (await apiRequest<{ employee: Employee }>("/employees", { method: "POST", body: JSON.stringify(input) })).employee,
  getLoginStatus: (id: string) => apiRequest<{ hasLogin: boolean; email?: string }>(`/employees/${id}/login`),
  createLogin: (id: string, input: { email: string; temporaryPassword: string }) =>
    apiRequest<{ user: { id: string; email: string } }>(`/employees/${id}/login`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  resetLoginPassword: (id: string, input: { temporaryPassword: string }) =>
    apiRequest<{ user: { id: string; email: string } }>(`/employees/${id}/login`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),
};
