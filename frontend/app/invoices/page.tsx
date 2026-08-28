"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/DataState";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency, formatDate } from "@/lib/currency";
import { tableHeadClass, tableWrapClass } from "@/lib/ui";
import { invoiceService } from "@/services/invoiceService";
import type { Invoice } from "@/types/api";

const clientLabel = (client: Invoice["client"]) => (typeof client === "string" ? "Client" : client.name);

const totalCents = (invoice: Invoice) =>
  invoice.lineItems.reduce((sum, item) => sum + Math.round(item.quantity * item.unitPriceCents), 0) * (1 - invoice.discountPercentage / 100);

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    invoiceService
      .list()
      .then(setInvoices)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load invoices"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <PageHeader eyebrow="Sales" title="Invoices" description="Approved amounts owed by clients — created only by converting an accepted estimate." />
      {error ? <ErrorState message={error} /> : null}
      {loading ? <LoadingState /> : null}
      {!loading ? (
        <div className={tableWrapClass}>
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className="px-4 py-3">Number</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Invoice Date</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {invoices.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-neutral-500" colSpan={6}>
                    No invoices yet. Convert an accepted estimate to create one.
                  </td>
                </tr>
              ) : (
                invoices.map((invoice) => (
                  <tr key={invoice._id} className="transition hover:bg-neutral-50">
                    <td className="px-4 py-4 font-medium">
                      <Link href={`/invoices/${invoice._id}`} className="hover:underline">
                        {invoice.number}
                      </Link>
                    </td>
                    <td className="px-4 py-4">{invoice.projectName}</td>
                    <td className="px-4 py-4">{clientLabel(invoice.client)}</td>
                    <td className="px-4 py-4">{formatDate(invoice.invoiceDate)}</td>
                    <td className="px-4 py-4 tabular-nums">{formatCurrency(totalCents(invoice))}</td>
                    <td className="px-4 py-4">
                      <StatusBadge status={invoice.status} />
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
