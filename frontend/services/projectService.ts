import { apiRequest } from "./apiClient";
import type { Project, ProjectProfitability, ProjectProfitabilitySummary, ProjectTaskPerformance, ProjectTimeSummary, Task } from "@/types/api";

export const projectService = {
  list: async () => (await apiRequest<{ projects: Project[] }>("/projects")).projects,
  get: async (id: string) => (await apiRequest<{ project: Project }>(`/projects/${id}`)).project,
  update: async (
    id: string,
    input: Partial<{ status: Project["status"]; assignedEmployees: { employee: string; allocationPercentage: number }[] }>,
  ) => (await apiRequest<{ project: Project }>(`/projects/${id}`, { method: "PATCH", body: JSON.stringify(input) })).project,
  getTimeSummary: (id: string) => apiRequest<ProjectTimeSummary>(`/projects/${id}/time-summary`),
  getProfitability: (id: string) => apiRequest<ProjectProfitability>(`/projects/${id}/profitability`),
  getProfitabilitySummary: async () =>
    (await apiRequest<{ projects: ProjectProfitabilitySummary[] }>("/projects/profitability-summary")).projects,
  getTasks: async (id: string) => (await apiRequest<{ tasks: Task[] }>(`/projects/${id}/tasks`)).tasks,
  getTaskPerformance: async (id: string) =>
    (await apiRequest<{ tasks: ProjectTaskPerformance[] }>(`/projects/${id}/task-performance`)).tasks,
};
