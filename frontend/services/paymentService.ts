import { apiRequest } from "./apiClient";
import type { Payment } from "@/types/api";

export const paymentService = {
  list: async () => (await apiRequest<{ payments: Payment[] }>("/payments")).payments,
  markReceived: async (id: string) =>
    (await apiRequest<{ payment: Payment }>(`/payments/${id}/receive`, { method: "PATCH" })).payment,
};
