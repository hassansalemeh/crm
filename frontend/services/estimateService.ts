import { apiRequest, apiRequestBlob } from "./apiClient";
import type { DocumentLineItem, DocumentTotals, Estimate, EstimateStatus, Invoice, PaymentMilestoneInput, Project } from "@/types/api";

export type EstimateInput = {
  client: string;
  projectName: string;
  lineItems: DocumentLineItem[];
  paymentMilestones?: PaymentMilestoneInput[];
  discountPercentage?: number;
  paymentTermsText?: string;
  timelineText?: string;
  notesText?: string;
  validUntil?: string;
};

export const estimateService = {
  list: async (status?: EstimateStatus) =>
    (await apiRequest<{ estimates: Estimate[] }>(`/estimates${status ? `?status=${status}` : ""}`)).estimates,
  get: (id: string) => apiRequest<{ estimate: Estimate; totals: DocumentTotals }>(`/estimates/${id}`),
  create: (input: EstimateInput) =>
    apiRequest<{ estimate: Estimate; totals: DocumentTotals }>("/estimates", { method: "POST", body: JSON.stringify(input) }),
  update: (id: string, input: Partial<EstimateInput>) =>
    apiRequest<{ estimate: Estimate; totals: DocumentTotals }>(`/estimates/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
  setStatus: async (id: string, status: EstimateStatus) =>
    (await apiRequest<{ estimate: Estimate }>(`/estimates/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) })).estimate,
  convert: (id: string) =>
    apiRequest<{ estimate: Estimate; invoice: Invoice; project: Project }>(`/estimates/${id}/convert`, { method: "POST", body: "{}" }),
  getPdfBlob: (id: string) => apiRequestBlob(`/estimates/${id}/pdf`),
};
