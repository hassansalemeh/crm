"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/DataState";
import { LineItemsEditor } from "@/components/LineItemsEditor";
import { PageHeader } from "@/components/PageHeader";
import { PaymentScheduleEditor } from "@/components/PaymentScheduleEditor";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency, formatDate } from "@/lib/currency";
import { buttonPrimaryClass, cardClass, inputClass, tableHeadClass, tableWrapClass } from "@/lib/ui";
import { clientService } from "@/services/clientService";
import { estimateService } from "@/services/estimateService";
import type { Client, DocumentLineItem, Estimate, PaymentMilestoneInput } from "@/types/api";

const computeTotalCents = (lineItems: DocumentLineItem[], discountPercentage: number) =>
  Math.round(lineItems.reduce((sum, item) => sum + Math.round(item.quantity * item.unitPriceCents), 0) * (1 - discountPercentage / 100));

const clientLabel = (client: Estimate["client"]) => (typeof client === "string" ? "Client" : client.name);

function NewEstimateForm({ clients, onClientsChanged, onCreated }: { clients: Client[]; onClientsChanged: () => void; onCreated: () => void }) {
  const [clientName, setClientName] = useState("");
  const [projectName, setProjectName] = useState("");
  const [lineItems, setLineItems] = useState<DocumentLineItem[]>([{ title: "", quantity: 1, unitPriceCents: 0 }]);
  const [paymentMilestones, setPaymentMilestones] = useState<PaymentMilestoneInput[]>([]);
  const [discountPercentage, setDiscountPercentage] = useState("0");
  const [validUntil, setValidUntil] = useState("");
  const [paymentTermsText, setPaymentTermsText] = useState("");
  const [timelineText, setTimelineText] = useState("");
  const [notesText, setNotesText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const trimmedName = clientName.trim();
      const existing = clients.find((client) => client.name.toLowerCase() === trimmedName.toLowerCase());
      let clientId = existing?._id;
      if (!clientId) {
        const created = await clientService.create({ name: trimmedName });
        clientId = created._id;
        onClientsChanged();
      }

      await estimateService.create({
        client: clientId,
        projectName,
        lineItems,
        paymentMilestones: paymentMilestones.length > 0 ? paymentMilestones : undefined,
        discountPercentage: Number(discountPercentage || 0),
        validUntil: validUntil || undefined,
        paymentTermsText: paymentTermsText || undefined,
        timelineText: timelineText || undefined,
        notesText: notesText || undefined,
      });
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create estimate");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`mb-6 space-y-4 ${cardClass}`}>
      <h3 className="text-lg font-semibold tracking-tight">New Estimate</h3>

      <div className="grid gap-2 sm:grid-cols-2">
        <input
          value={clientName}
          onChange={(event) => setClientName(event.target.value)}
          placeholder="Client / company name"
          list="client-name-options"
          className={inputClass}
        />
        <datalist id="client-name-options">
          {clients.map((client) => (
            <option key={client._id} value={client.name} />
          ))}
        </datalist>
        <input value={projectName} onChange={(event) => setProjectName(event.target.value)} placeholder="Project name" className={inputClass} />
      </div>

      <form onSubmit={submit} className="space-y-4">
        <LineItemsEditor items={lineItems} onChange={setLineItems} />

        <PaymentScheduleEditor
          milestones={paymentMilestones}
          onChange={setPaymentMilestones}
          lineItems={lineItems}
          totalCents={computeTotalCents(lineItems, Number(discountPercentage || 0))}
        />

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm text-neutral-500">
            Discount %
            <input value={discountPercentage} onChange={(event) => setDiscountPercentage(event.target.value)} type="number" min="0" max="100" className={`mt-1 ${inputClass}`} />
          </label>
          <label className="text-sm text-neutral-500">
            Valid until
            <input value={validUntil} onChange={(event) => setValidUntil(event.target.value)} type="date" className={`mt-1 ${inputClass}`} />
          </label>
        </div>

        <textarea value={paymentTermsText} onChange={(event) => setPaymentTermsText(event.target.value)} placeholder="Payment terms" rows={3} className={`w-full ${inputClass}`} />
        <textarea value={timelineText} onChange={(event) => setTimelineText(event.target.value)} placeholder="Timeline" rows={2} className={`w-full ${inputClass}`} />
        <textarea value={notesText} onChange={(event) => setNotesText(event.target.value)} placeholder="Notes / exclusions" rows={3} className={`w-full ${inputClass}`} />

        {error ? <p className="text-sm text-neutral-950">{error}</p> : null}
        <button disabled={saving || !clientName.trim() || !projectName} className={buttonPrimaryClass}>
          {saving ? "Creating..." : "Create draft estimate"}
        </button>
      </form>
    </div>
  );
}

export default function EstimatesPage() {
  const [estimates, setEstimates] = useState<Estimate[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const load = () =>
    Promise.all([estimateService.list(), clientService.list()]).then(([estimateList, clientList]) => {
      setEstimates(estimateList);
      setClients(clientList);
    });

  useEffect(() => {
    load()
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load estimates"))
      .finally(() => setLoading(false));
  }, []);

  const totalCents = (estimate: Estimate) =>
    estimate.lineItems.reduce((sum, item) => sum + Math.round(item.quantity * item.unitPriceCents), 0) * (1 - estimate.discountPercentage / 100);

  return (
    <AppShell>
      <PageHeader eyebrow="Sales" title="Estimates" description="Proposals sent to clients. Nothing here touches cash, forecast, or a project until it's converted." />
      {error ? <ErrorState message={error} /> : null}

      {!showCreate ? (
        <button onClick={() => setShowCreate(true)} className={`mb-6 ${buttonPrimaryClass}`}>
          <Plus size={16} />
          New Estimate
        </button>
      ) : (
        <NewEstimateForm
          clients={clients}
          onClientsChanged={() => clientService.list().then(setClients)}
          onCreated={() => {
            setShowCreate(false);
            load();
          }}
        />
      )}

      {loading ? <LoadingState /> : null}
      {!loading ? (
        <div className={tableWrapClass}>
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className="px-4 py-3">Number</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Valid Until</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {estimates.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-neutral-500" colSpan={6}>
                    No estimates yet.
                  </td>
                </tr>
              ) : (
                estimates.map((estimate) => (
                  <tr key={estimate._id} className="transition hover:bg-neutral-50">
                    <td className="px-4 py-4 font-medium">
                      <Link href={`/estimates/${estimate._id}`} className="hover:underline">
                        {estimate.number}
                      </Link>
                    </td>
                    <td className="px-4 py-4">{estimate.projectName}</td>
                    <td className="px-4 py-4">{clientLabel(estimate.client)}</td>
                    <td className="px-4 py-4 tabular-nums">{formatCurrency(totalCents(estimate))}</td>
                    <td className="px-4 py-4">{estimate.validUntil ? formatDate(estimate.validUntil) : "—"}</td>
                    <td className="px-4 py-4">
                      <StatusBadge status={estimate.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : null}
    </AppShell>
  );
}
