"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/DataState";
import { MetricCard } from "@/components/MetricCard";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency, formatDate } from "@/lib/currency";
import { cardClass } from "@/lib/ui";
import { dashboardService } from "@/services/dashboardService";
import type { DashboardSummary } from "@/types/api";

export default function ForecastPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    dashboardService.getSummary().then(setSummary).catch((err) => setError(err.message));
  }, []);

  return (
    <AppShell>
      <PageHeader eyebrow="90-day outlook" title="Forecast" />
      {error ? <ErrorState message={error} /> : null}
      {!summary && !error ? <LoadingState /> : null}
      {summary ? (
        <div className="space-y-6">
          <p className="text-sm text-neutral-500">
            Rolling window from {formatDate(summary.forecastStartDate)} to {formatDate(summary.forecastEndDate)}.
          </p>
          <section className="grid gap-4 md:grid-cols-3">
            <MetricCard label="Expected Collections" valueCents={summary.expected90DayCollectionsCents} />
            <MetricCard label="Forecast Expenses" valueCents={summary.forecastOperatingExpensesCents} />
            <MetricCard label="Projected Cash" valueCents={summary.projectedCashCents} emphasis />
          </section>
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {summary.forecast.map((month) => (
              <div key={month.month} className={cardClass}>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold tracking-tight">{month.month}</h3>
                  <StatusBadge status={month.status} />
                </div>
                <p className="mt-2 text-xs text-neutral-500">
                  {formatDate(month.periodStart)} to {formatDate(month.periodEnd)}
                </p>
                <dl className="mt-5 space-y-3 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-neutral-500">Expected collections</dt>
                    <dd className="font-medium tabular-nums">{formatCurrency(month.expectedCollectionsCents)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-neutral-500">Operating expenses</dt>
                    <dd className="font-medium tabular-nums">{formatCurrency(month.operatingExpensesCents)}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-t border-neutral-200 pt-3">
                    <dt className="text-neutral-500">Net</dt>
                    <dd className="font-semibold tabular-nums">{formatCurrency(month.netMovementCents)}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </section>
          <p className="text-sm leading-6 text-neutral-500">{summary.forecastExpenseAssumption}</p>
        </div>
      ) : null}
    </AppShell>
  );
}
