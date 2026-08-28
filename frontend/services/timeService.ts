import { apiRequest } from "./apiClient";
import type { MyProjectSummaryRow, MyTaskSummaryRow, TimeEntry, WorkProject } from "@/types/api";

export type HistoryRange = "today" | "week" | "month" | "quarter" | "custom";

export const timeService = {
  startTimer: async (input: { project?: string; task?: string; description?: string; note?: string }) =>
    (await apiRequest<{ entry: TimeEntry }>("/time/start", { method: "POST", body: JSON.stringify(input) })).entry,
  stopTimer: async (input: { description?: string; note?: string } = {}) =>
    (await apiRequest<{ entry: TimeEntry }>("/time/stop", { method: "POST", body: JSON.stringify(input) })).entry,
  addManual: async (input: { project?: string; task?: string; startedAt: string; endedAt: string; description?: string; note?: string }) =>
    (await apiRequest<{ entry: TimeEntry }>("/time/manual", { method: "POST", body: JSON.stringify(input) })).entry,
  updateManual: async (
    id: string,
    input: Partial<{ project: string; task: string; startedAt: string; endedAt: string; description?: string; note?: string }>,
  ) =>
    (await apiRequest<{ entry: TimeEntry }>(`/time/manual/${id}`, { method: "PATCH", body: JSON.stringify(input) }))
      .entry,
  deleteManual: (id: string) => apiRequest<null>(`/time/manual/${id}`, { method: "DELETE" }),
  getActiveTimer: async () => (await apiRequest<{ entry: TimeEntry | null }>("/time/me/active")).entry,
  getToday: () => apiRequest<{ entries: TimeEntry[]; totalMinutes: number }>("/time/me/today"),
  getHistory: async (range: HistoryRange, from?: string, to?: string) => {
    const params = new URLSearchParams({ range });
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    return (await apiRequest<{ entries: TimeEntry[] }>(`/time/me/history?${params.toString()}`)).entries;
  },
  getMyProjects: async () => (await apiRequest<{ projects: WorkProject[] }>("/time/me/projects")).projects,
  getMyProjectSummary: async (range: HistoryRange, from?: string, to?: string) => {
    const params = new URLSearchParams({ range });
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    return (await apiRequest<{ projects: MyProjectSummaryRow[] }>(`/time/me/project-summary?${params.toString()}`)).projects;
  },
  getMyTaskSummary: async (range: HistoryRange, from?: string, to?: string) => {
    const params = new URLSearchParams({ range });
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    return (await apiRequest<{ tasks: MyTaskSummaryRow[] }>(`/time/me/task-summary?${params.toString()}`)).tasks;
  },
  listAll: async (filters: { employee?: string; project?: string; from?: string; to?: string } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    const query = params.toString();
    return (await apiRequest<{ entries: TimeEntry[] }>(`/time${query ? `?${query}` : ""}`)).entries;
  },
};
