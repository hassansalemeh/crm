"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, Download, Eye, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/DataState";
import { LineItemsEditor } from "@/components/LineItemsEditor";
import { PageHeader } from "@/components/PageHeader";
import { PaymentScheduleEditor } from "@/components/PaymentScheduleEditor";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency, formatDate } from "@/lib/currency";
import { downloadPdfBlob, openPdfBlob } from "@/lib/pdf";
import { buttonPrimaryClass, buttonSecondaryClass, cardClass, inputClass } from "@/lib/ui";
import { estimateService } from "@/services/estimateService";
import type { DocumentLineItem, DocumentTotals, Estimate, EstimateStatus, PaymentMilestoneInput } from "@/types/api";

const clientName = (client: Estimate["client"]) => (typeof client === "string" ? "Client" : client.name);
const clientDetails = (client: Estimate["client"]) => (typeof client === "string" ? null : client);

const STATUS_ACTIONS: { status: EstimateStatus; label: string }[] = [
  { status: "SENT", label: "Mark Sent" },
  { status: "NEGOTIATING", label: "Mark Negotiating" },
  { status: "REJECTED", label: "Mark Rejected" },
];

export default function EstimateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [totals, setTotals] = useState<DocumentTotals | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [converting, setConverting] = useState(false);

  const [projectName, setProjectName] = useState("");
  const [lineItems, setLineItems] = useState<DocumentLineItem[]>([]);
  const [paymentMilestones, setPaymentMilestones] = useState<PaymentMilestoneInput[]>([]);
  const [discountPercentage, setDiscountPercentage] = useState("0");
  const [validUntil, setValidUntil] = useState("");
  const [paymentTermsText, setPaymentTermsText] = useState("");
  const [timelineText, setTimelineText] = useState("");
  const [notesText, setNotesText] = useState("");

  const load = () =>
    estimateService.get(id).then(({ estimate: data, totals: totalsData }) => {
      setEstimate(data);
      setTotals(totalsData);
      setProjectName(data.projectName);
      setLineItems(data.lineItems);
      setPaymentMilestones(data.paymentMilestones.map((milestone) => ({ ...milestone, dueDate: milestone.dueDate.slice(0, 10) })));
      setDiscountPercentage(String(data.discountPercentage));
      setValidUntil(data.validUntil ? data.validUntil.slice(0, 10) : "");
      setPaymentTermsText(data.paymentTermsText ?? "");
      setTimelineText(data.timelineText ?? "");
      setNotesText(data.notesText ?? "");
    });

  useEffect(() => {
    load().catch((err) => setError(err instanceof Error ? err.message : "Could not load estimate"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const isLocked = Boolean(estimate?.invoiceId);

  const saveChanges = async () => {
    setSaving(true);
    setError("");
    try {
      const result = await estimateService.update(id, {
        projectName,
        lineItems,
        paymentMilestones,
        discountPercentage: Number(discountPercentage || 0),
        validUntil: validUntil || undefined,
        paymentTermsText: paymentTermsText || undefined,
        timelineText: timelineText || undefined,
        notesText: notesText || undefined,
      });
      setEstimate(result.estimate);
      setTotals(result.totals);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save changes");
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (status: EstimateStatus) => {
    setError("");
    try {
      const updated = await estimateService.setStatus(id, status);
      setEstimate(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status");
    }
  };

  const convert = async () => {
    setConverting(true);
    setError("");
    try {
      const result = await estimateService.convert(id);
      setEstimate(result.estimate);
      router.push(`/invoices/${result.invoice._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not convert to invoice");
      setConverting(false);
    }
  };

  const previewPdf = () => estimateService.getPdfBlob(id).then(openPdfBlob);
  const downloadPdf = () => estimateService.getPdfBlob(id).then((blob) => downloadPdfBlob(blob, `${estimate?.number}.pdf`));

  if (error && !estimate) return <AppShell><ErrorState message={error} /></AppShell>;
  if (!estimate || !totals) return <AppShell><LoadingState /></AppShell>;

  const client = clientDetails(estimate.client);

  return (
    <AppShell>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader eyebrow={clientName(estimate.client)} title={estimate.number} />
        <StatusBadge status={estimate.status} />
      </div>

      {error ? <div className="mb-6"><ErrorState message={error} /></div> : null}

      {isLocked ? (
        <div className="mb-6 flex items-center gap-2 rounded-xl border-2 border-neutral-950 bg-white p-4 text-sm">
          <ArrowRight size={16} />
          This estimate was converted to an invoice and can no longer be edited.
          {estimate.invoiceId ? (
            <Link href={`/invoices/${estimate.invoiceId}`} className="font-semibold underline">
              View invoice
            </Link>
          ) : null}
        </div>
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
        {!isLocked &&
          STATUS_ACTIONS.filter((action) => action.status !== estimate.status).map((action) => (
            <button key={action.status} onClick={() => setStatus(action.status)} className={buttonSecondaryClass}>
              <Send size={14} />
              {action.label}
            </button>
          ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_0.7fr]">
        <div className="space-y-4">
          <div className={cardClass}>
            <label className="block text-sm font-medium text-neutral-700">
              Project name
              <input value={projectName} onChange={(event) => setProjectName(event.target.value)} disabled={isLocked} className={`mt-1 ${inputClass}`} />
            </label>
          </div>

          <LineItemsEditor items={lineItems} onChange={isLocked ? () => undefined : setLineItems} />

          <PaymentScheduleEditor
            milestones={paymentMilestones}
            onChange={isLocked ? () => undefined : setPaymentMilestones}
            lineItems={lineItems}
            totalCents={totals.totalCents}
          />

          <div className={`grid gap-2 sm:grid-cols-2 ${cardClass}`}>
            <label className="text-sm text-neutral-500">
              Discount %
              <input value={discountPercentage} onChange={(event) => setDiscountPercentage(event.target.value)} disabled={isLocked} type="number" min="0" max="100" className={`mt-1 ${inputClass}`} />
            </label>
            <label className="text-sm text-neutral-500">
              Valid until
              <input value={validUntil} onChange={(event) => setValidUntil(event.target.value)} disabled={isLocked} type="date" className={`mt-1 ${inputClass}`} />
            </label>
          </div>

          <div className={`space-y-3 ${cardClass}`}>
            <label className="block text-sm text-neutral-500">
              Payment terms
              <textarea value={paymentTermsText} onChange={(event) => setPaymentTermsText(event.target.value)} disabled={isLocked} rows={3} className={`mt-1 w-full ${inputClass}`} />
            </label>
            <label className="block text-sm text-neutral-500">
              Timeline
              <textarea value={timelineText} onChange={(event) => setTimelineText(event.target.value)} disabled={isLocked} rows={2} className={`mt-1 w-full ${inputClass}`} />
            </label>
            <label className="block text-sm text-neutral-500">
              Notes / exclusions
              <textarea value={notesText} onChange={(event) => setNotesText(event.target.value)} disabled={isLocked} rows={3} className={`mt-1 w-full ${inputClass}`} />
            </label>
          </div>

          {!isLocked ? (
            <button onClick={saveChanges} disabled={saving} className={buttonPrimaryClass}>
              {saving ? "Saving..." : "Save changes"}
            </button>
          ) : null}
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
              <div className="flex justify-between border-t border-neutral-200 pt-2 font-semibold"><dt>Grand Total</dt><dd className="tabular-nums">{formatCurrency(totals.totalCents)}</dd></div>
            </dl>
          </div>

          {!isLocked ? (
            <div className={`border-2 border-neutral-950 ${cardClass}`}>
              <h3 className="text-sm font-semibold">Approve &amp; Convert to Invoice</h3>
              <p className="mt-1 text-sm text-neutral-500">Creates the invoice and project using this exact accepted amount — {formatCurrency(totals.totalCents)}.</p>
              <button onClick={convert} disabled={converting} className={`mt-4 w-full ${buttonPrimaryClass}`}>
                <ArrowRight size={16} />
                {converting ? "Converting..." : "Approve & Convert to Invoice"}
              </button>
            </div>
          ) : null}

          {estimate.acceptedAt ? <p className="text-xs text-neutral-400">Accepted {formatDate(estimate.acceptedAt)}</p> : null}
          {estimate.sentAt ? <p className="text-xs text-neutral-400">Sent {formatDate(estimate.sentAt)}</p> : null}
        </div>
      </div>
    </AppShell>
  );
}
