"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, Download, Eye, Plus, XCircle } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/DataState";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency, formatDate } from "@/lib/currency";
import { downloadPdfBlob, openPdfBlob } from "@/lib/pdf";
import { buttonPrimaryClass, buttonSecondaryClass, cardClass, inputClass, tableHeadClass } from "@/lib/ui";
import type { InvoicePaymentStatusInfo } from "@/services/invoiceService";
import { invoiceService } from "@/services/invoiceService";
import { paymentService } from "@/services/paymentService";
import type { DocumentTotals, Invoice, Payment } from "@/types/api";

const clientDetails = (client: Invoice["client"]) => (typeof client === "string" ? null : client);

function AddMilestoneForm({ onAdd }: { onAdd: (input: { name: string; amountCents: number; dueDate: string }) => Promise<void> }) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onAdd({ name, amountCents: Math.round(Number(amount || 0) * 100), dueDate });
      setName("");
      setAmount("");
      setDueDate("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add milestone");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
      <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Milestone name" className={`lg:col-span-2 ${inputClass}`} required />
      <input value={amount} onChange={(event) => setAmount(event.target.value)} type="number" step="0.01" min="0" placeholder="Amount" className={inputClass} required />
      <input value={dueDate} onChange={(event) => setDueDate(event.target.value)} type="date" className={inputClass} required />
      <button disabled={saving} className={`lg:col-span-4 ${buttonPrimaryClass}`}>
        <Plus size={14} />
        {saving ? "Adding..." : "Add milestone"}
      </button>
      {error ? <p className="text-sm text-neutral-950 lg:col-span-4">{error}</p> : null}
    </form>
  );
}

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [totals, setTotals] = useState<DocumentTotals | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [paymentStatus, setPaymentStatus] = useState<InvoicePaymentStatusInfo | null>(null);
  const [error, setError] = useState("");

  const load = () =>
    invoiceService.get(id).then((data) => {
      setInvoice(data.invoice);
      setTotals(data.totals);
      setPayments(data.payments);
      setPaymentStatus(data.paymentStatus);
    });

  useEffect(() => {
    load().catch((err) => setError(err instanceof Error ? err.message : "Could not load invoice"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const addMilestone = async (input: { name: string; amountCents: number; dueDate: string }) => {
    await invoiceService.addPaymentMilestones(id, [input]);
    await load();
  };

  const markReceived = async (paymentId: string) => {
    await paymentService.markReceived(paymentId);
    await load();
  };

  const cancelInvoice = async () => {
    const updated = await invoiceService.setStatus(id, "CANCELLED");
    setInvoice(updated);
  };
  const sendInvoice = async () => {
    const updated = await invoiceService.setStatus(id, "SENT");
    setInvoice(updated);
  };

  const previewPdf = () => invoiceService.getPdfBlob(id).then(openPdfBlob);
  const downloadPdf = () => invoiceService.getPdfBlob(id).then((blob) => downloadPdfBlob(blob, `${invoice?.number}.pdf`));

  if (error && !invoice) return <AppShell><ErrorState message={error} /></AppShell>;
  if (!invoice || !totals || !paymentStatus) return <AppShell><LoadingState /></AppShell>;

  const client = clientDetails(invoice.client);
  const project = typeof invoice.project === "object" ? invoice.project : null;
  const milestoneSum = payments.reduce((sum, payment) => sum + payment.amountCents, 0);

  return (
    <AppShell>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader eyebrow={client?.name ?? "Client"} title={invoice.number} />
        <StatusBadge status={paymentStatus.derivedStatus} />
      </div>

      {error ? <div className="mb-6"><ErrorState message={error} /></div> : null}

      {project ? (
        <p className="mb-6 text-sm text-neutral-500">
          Project:{" "}
          <Link href={`/projects/${project._id}`} className="font-medium text-neutral-950 underline">
            {project.name}
          </Link>
        </p>
      ) : null}

      <div className="mb-6 flex flex-wrap gap-2">
        <button onClick={previewPdf} className={buttonSecondaryClass}>
          <Eye size={14} />
          Preview PDF
        </button>
        <button onClick={downloadPdf} className={buttonSecondaryClass}>
          <Download size={14} />
          Download PDF
        </button>
        {invoice.status === "DRAFT" ? (
          <button onClick={sendInvoice} className={buttonSecondaryClass}>
            <CheckCircle2 size={14} />
            Mark Sent
          </button>
        ) : null}
        {invoice.status !== "CANCELLED" ? (
          <button onClick={cancelInvoice} className={buttonSecondaryClass}>
            <XCircle size={14} />
            Cancel Invoice
          </button>
        ) : null}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_0.7fr]">
        <div className="space-y-4">
          <div className={cardClass}>
            <h3 className="text-lg font-semibold tracking-tight">{invoice.projectName}</h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[500px] text-left text-sm">
                <thead className={tableHeadClass}>
                  <tr>
                    <th className="py-2">Service</th>
                    <th className="py-2 text-right">Qty</th>
                    <th className="py-2 text-right">Unit Price</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {totals.lineItems.map((item, index) => (
                    <tr key={index}>
                      <td className="py-3">
                        <p className="font-medium">{item.code ? `${item.code} - ${item.title}` : item.title}</p>
                        {item.description ? <p className="mt-1 max-w-md whitespace-pre-line text-xs text-neutral-500">{item.description}</p> : null}
                      </td>
                      <td className="py-3 text-right tabular-nums">{item.quantity}</td>
                      <td className="py-3 text-right tabular-nums">{formatCurrency(item.unitPriceCents)}</td>
                      <td className="py-3 text-right font-medium tabular-nums">{formatCurrency(item.amountCents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-semibold tracking-tight">Payment Milestones</h3>
              <span className="text-sm text-neutral-500">
                {formatCurrency(milestoneSum)} scheduled of {formatCurrency(totals.totalCents)}
              </span>
            </div>
            <div className="mt-4 space-y-2">
              {payments.length === 0 ? (
                <p className="text-sm text-neutral-500">No payment milestones yet.</p>
              ) : (
                payments.map((payment) => (
                  <div key={payment._id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-neutral-200 px-3 py-2.5 text-sm">
                    <div>
                      <p className="font-medium">{payment.name}</p>
                      <p className="text-xs text-neutral-500">Due {formatDate(payment.dueDate)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="tabular-nums">{formatCurrency(payment.amountCents)}</span>
                      <StatusBadge status={payment.status} />
                      {payment.status !== "RECEIVED" ? (
                        <button onClick={() => markReceived(payment._id)} className={buttonSecondaryClass}>
                          <CheckCircle2 size={14} />
                          Mark as received
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="mt-4 border-t border-neutral-200 pt-4">
              <AddMilestoneForm onAdd={addMilestone} />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className={cardClass}>
            <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-neutral-400">Client</h3>
            <p className="mt-2 font-medium">{client?.name}</p>
            {client?.contactName ? <p className="text-sm text-neutral-500">{client.contactName}</p> : null}
            {client?.phone ? <p className="text-sm text-neutral-500">{client.phone}</p> : null}
            {client?.email ? <p className="text-sm text-neutral-500">{client.email}</p> : null}
          </div>

          <div className={cardClass}>
            <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-neutral-400">Totals</h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-neutral-500">Subtotal</dt><dd className="tabular-nums">{formatCurrency(totals.subtotalCents)}</dd></div>
              {totals.discountCents > 0 ? (
                <div className="flex justify-between"><dt className="text-neutral-500">{totals.discountPercentage}% Discount</dt><dd className="tabular-nums">-{formatCurrency(totals.discountCents)}</dd></div>
              ) : null}
              <div className="flex justify-between border-t border-neutral-200 pt-2 font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatCurrency(totals.totalCents)}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Collected</dt><dd className="tabular-nums">{formatCurrency(paymentStatus.collectedCents)}</dd></div>
              <div className="flex justify-between font-semibold"><dt>Amount Due</dt><dd className="tabular-nums">{formatCurrency(paymentStatus.remainingCents)}</dd></div>
            </dl>
          </div>

          {invoice.estimateId ? (
            <p className="text-xs text-neutral-400">
              Created from{" "}
              <Link href={`/estimates/${invoice.estimateId}`} className="underline">
                estimate
              </Link>
            </p>
          ) : null}
        </div>
      </div>
    </AppShell>
  );
}
