"use client";

import { CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/DataState";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency, formatDate } from "@/lib/currency";
import { buttonSecondaryClass, tableHeadClass, tableWrapClass } from "@/lib/ui";
import { paymentService } from "@/services/paymentService";
import type { Payment } from "@/types/api";

const projectName = (payment: Payment) =>
  typeof payment.project === "string" ? "Project" : `${payment.project.name} · ${payment.project.clientName}`;

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () =>
    paymentService
      .list()
      .then(setPayments)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const markReceived = async (id: string) => {
    await paymentService.markReceived(id);
    await load();
  };

  return (
    <AppShell>
      <PageHeader eyebrow="Collections" title="Payments" description="Every milestone across projects, and what's still outstanding." />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && !error ? (
        <div className={tableWrapClass}>
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className="px-4 py-3">Milestone</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Due</th>
                <th className="px-4 py-3">Received</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {payments.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-neutral-500" colSpan={7}>
                    No payments recorded yet.
                  </td>
                </tr>
              ) : (
                payments.map((payment) => (
                  <tr key={payment._id} className="transition hover:bg-neutral-50">
                    <td className="px-4 py-4 font-medium">{payment.name}</td>
                    <td className="px-4 py-4">{projectName(payment)}</td>
                    <td className="px-4 py-4 tabular-nums">{formatCurrency(payment.amountCents)}</td>
                    <td className="px-4 py-4">{formatDate(payment.dueDate)}</td>
                    <td className="px-4 py-4">{formatDate(payment.receivedDate)}</td>
                    <td className="px-4 py-4">
                      <StatusBadge status={payment.status} />
                    </td>
                    <td className="px-4 py-4">
                      {payment.status !== "RECEIVED" ? (
                        <button onClick={() => markReceived(payment._id)} className={buttonSecondaryClass}>
                          <CheckCircle2 size={14} />
                          Mark as received
                        </button>
                      ) : (
                        <span className="text-neutral-400">Done</span>
                      )}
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
