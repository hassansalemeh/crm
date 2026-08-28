import { apiRequest, apiRequestBlob } from "./apiClient";
import type { DocumentTotals, Invoice, InvoiceStatus, Payment } from "@/types/api";

export type InvoicePaymentStatusInfo = { collectedCents: number; remainingCents: number; derivedStatus: string };

export const invoiceService = {
  list: async (status?: InvoiceStatus) => (await apiRequest<{ invoices: Invoice[] }>(`/invoices${status ? `?status=${status}` : ""}`)).invoices,
  get: (id: string) =>
    apiRequest<{ invoice: Invoice; totals: DocumentTotals; payments: Payment[]; paymentStatus: InvoicePaymentStatusInfo }>(`/invoices/${id}`),
  setStatus: async (id: string, status: InvoiceStatus) =>
    (await apiRequest<{ invoice: Invoice }>(`/invoices/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) })).invoice,
  addPaymentMilestones: async (id: string, milestones: { name: string; amountCents: number; dueDate: string }[]) =>
    (await apiRequest<{ payments: Payment[] }>(`/invoices/${id}/payments`, { method: "POST", body: JSON.stringify({ milestones }) })).payments,
  getPdfBlob: (id: string) => apiRequestBlob(`/invoices/${id}/pdf`),
};
