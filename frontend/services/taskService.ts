import { apiRequest } from "./apiClient";
import type { MyTaskAnalytics, Task, TaskPriority, TaskStatus, TaskSummary } from "@/types/api";

export type TaskFilters = {
  project?: string;
  employee?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  quick?: "today" | "overdue" | "in-progress" | "completed";
  dueFrom?: string;
  dueTo?: string;
};

const toQuery = (filters: TaskFilters) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const query = params.toString();
  return query ? `?${query}` : "";
};

export const taskService = {
  list: async (filters: TaskFilters = {}) => (await apiRequest<{ tasks: Task[] }>(`/tasks${toQuery(filters)}`)).tasks,
  getSummary: () => apiRequest<TaskSummary>("/tasks/summary"),
  create: async (input: {
    project: string;
    assignedEmployee: string;
    title: string;
    description?: string;
    startDate?: string;
    dueDate: string;
    priority: TaskPriority;
    estimatedMinutes?: number;
  }) => (await apiRequest<{ task: Task }>("/tasks", { method: "POST", body: JSON.stringify(input) })).task,
  update: async (id: string, input: Partial<{ title: string; description: string; dueDate: string; priority: TaskPriority; estimatedMinutes: number; assignedEmployee: string }>) =>
    (await apiRequest<{ task: Task }>(`/tasks/${id}`, { method: "PATCH", body: JSON.stringify(input) })).task,
  remove: (id: string) => apiRequest<null>(`/tasks/${id}`, { method: "DELETE" }),
  updateStatus: async (id: string, status: TaskStatus) =>
    (await apiRequest<{ task: Task }>(`/tasks/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) })).task,
  getMy: async () => (await apiRequest<{ tasks: Task[] }>("/tasks/me")).tasks,
  getMyAnalytics: () => apiRequest<MyTaskAnalytics>("/tasks/me/analytics"),
};
