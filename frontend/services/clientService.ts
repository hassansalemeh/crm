import { apiRequest } from "./apiClient";
import type { Client } from "@/types/api";

export const clientService = {
  list: async () => (await apiRequest<{ clients: Client[] }>("/clients")).clients,
  get: async (id: string) => (await apiRequest<{ client: Client }>(`/clients/${id}`)).client,
  create: async (input: { name: string; contactName?: string; email?: string; phone?: string; notes?: string }) =>
    (await apiRequest<{ client: Client }>("/clients", { method: "POST", body: JSON.stringify(input) })).client,
  update: async (id: string, input: Partial<{ name: string; contactName?: string; email?: string; phone?: string; notes?: string }>) =>
    (await apiRequest<{ client: Client }>(`/clients/${id}`, { method: "PATCH", body: JSON.stringify(input) })).client,
};
