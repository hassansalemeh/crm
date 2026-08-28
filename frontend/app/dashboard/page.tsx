"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarClock,
  CalendarRange,
  CheckSquare,
  FolderKanban,
  History,
  PiggyBank,
  ShieldCheck,
  Split,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/DataState";
import { MetricCard } from "@/components/MetricCard";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency, formatDate } from "@/lib/currency";
import { dashboardService } from "@/services/dashboardService";
import type { DashboardSummary } from "@/types/api";

function MoneyLine({
  label,
  valueCents,
  strong = false,
}: {
  label: string;
  valueCents: number;
  strong?: boolean;
}) {
  return (
    <div className={`flex justify-between gap-4 ${strong ? "font-semibold text-neutral-950" : ""}`}>
      <dt className={strong ? "" : "text-neutral-500"}>{label}</dt>
      <dd>{formatCurrency(valueCents)}</dd>
    </div>
  );
}

const getForecastCollectionsTotal = (summary: DashboardSummary): number =>
  summary.forecast.reduce((sum, month) => sum + month.expectedCollectionsCents, 0);

const getCashProjectLabel = (project: DashboardSummary["cashTransactions"][number]["projectId"]) => {
  if (!project || typeof project === "string") return "";
  return `${project.name} · ${project.clientName}`;
};

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    dashboardService.getSummary().then(setSummary).catch((err) => setError(err.message));
  }, []);

  return (
    <AppShell>
      <PageHeader
        eyebrow="Cash planning"
        title="Management Dashboard"
        description="Where the company stands today, and what's safe to move."
      />
      {error ? <ErrorState message={error} /> : null}
      {!summary && !error ? <LoadingState /> : null}
      {summary ? (
        <div className="space-y-8">
          <Link
            href="/tasks"
            className="group flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-200 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(20,20,15,0.04)] transition hover:border-neutral-300"
          >
            <div className="flex items-center gap-2 text-sm font-semibold tracking-tight text-neutral-950">
              <CheckSquare size={16} className="text-neutral-400" />
              Tasks
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
              <span>
                <span className="font-semibold tabular-nums">{summary.taskSummary.active}</span>{" "}
                <span className="text-neutral-500">active</span>
              </span>
              <span>
                <span className="font-semibold tabular-nums">{summary.taskSummary.dueToday}</span>{" "}
                <span className="text-neutral-500">due today</span>
              </span>
              <span className={summary.taskSummary.overdue > 0 ? "font-semibold text-neutral-950" : ""}>
                <span className="font-semibold tabular-nums">{summary.taskSummary.overdue}</span>{" "}
                <span className={summary.taskSummary.overdue > 0 ? "" : "text-neutral-500"}>overdue</span>
              </span>
              <span>
                <span className="font-semibold tabular-nums">{summary.taskSummary.completedThisWeek}</span>{" "}
                <span className="text-neutral-500">completed this week</span>
              </span>
            </div>
            <ArrowRight size={16} className="text-neutral-300 transition group-hover:translate-x-0.5 group-hover:text-neutral-950" />
          </Link>

          <section className="grid gap-4 lg:grid-cols-3">
            <MetricCard
              label="Current Cash"
              valueCents={summary.currentCashCents}
              detail={`${formatCurrency(summary.openingCashBalanceCents)} opening + ${formatCurrency(
                summary.totalCashInflowsCents,
              )} inflows - ${formatCurrency(summary.totalCashOutflowsCents)} outflows`}
              icon={Wallet}
            />
            <MetricCard label="Active Projects" detail={String(summary.activeProjects)} icon={FolderKanban} />
            <MetricCard
              label="Safe To Distribute"
              valueCents={summary.safeOwnerDistributionCents}
              detail={
                summary.safeOwnerDistributionCents > 0
                  ? `${formatCurrency(summary.safeDistributionPerOwnerCents)} per owner`
                  : "Keep cash inside company"
              }
              icon={Split}
              emphasis
            />
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Monthly Overhead" valueCents={summary.monthlyOverheadCents} icon={CalendarClock} />
            <MetricCard
              label="Expected Next 30 Days"
              valueCents={summary.expectedPaymentsNext30DaysCents}
              icon={CalendarRange}
            />
            <MetricCard
              label="Expected Next 90 Days"
              valueCents={summary.expectedPaymentsNext90DaysCents}
              detail={`${formatDate(summary.forecastStartDate)} to ${formatDate(summary.forecastEndDate)}`}
              icon={CalendarRange}
            />
            <MetricCard label="Operating Reserve" valueCents={summary.operatingReserveCents} icon={ShieldCheck} />
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
            <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-[0_1px_2px_rgba(20,20,15,0.04)]">
              <h3 className="text-lg font-semibold tracking-tight">90-Day Forecast</h3>
              <p className="mt-1.5 text-sm text-neutral-500">
                Rolling window from {formatDate(summary.forecastStartDate)} to {formatDate(summary.forecastEndDate)}.
              </p>
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="border-b border-neutral-200 text-xs font-medium uppercase tracking-[0.12em] text-neutral-400">
                    <tr>
                      <th className="py-3">Period</th>
                      <th className="py-3">Expected Collections</th>
                      <th className="py-3">Operating Expenses</th>
                      <th className="py-3">Net</th>
                      <th className="py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {summary.forecast.map((month) => (
                      <tr key={month.month} className="transition hover:bg-neutral-50">
                        <td className="py-4 font-medium">
                          {month.month}
                          <span className="mt-1 block text-xs font-normal text-neutral-500">
                            {formatDate(month.periodStart)} to {formatDate(month.periodEnd)}
                          </span>
                        </td>
                        <td className="py-4 tabular-nums">{formatCurrency(month.expectedCollectionsCents)}</td>
                        <td className="py-4 tabular-nums">{formatCurrency(month.operatingExpensesCents)}</td>
                        <td className="py-4 tabular-nums">{formatCurrency(month.netMovementCents)}</td>
                        <td className="py-4">
                          <StatusBadge status={month.status} />
                        </td>
                      </tr>
                    ))}
                    <tr className="font-semibold">
                      <td className="py-4">Total</td>
                      <td className="py-4 tabular-nums">{formatCurrency(getForecastCollectionsTotal(summary))}</td>
                      <td className="py-4 tabular-nums">{formatCurrency(summary.forecastOperatingExpensesCents)}</td>
                      <td className="py-4 tabular-nums">{formatCurrency(summary.expected90DayNetCashCents)}</td>
                      <td className="py-4"></td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-sm leading-6 text-neutral-500">{summary.forecastExpenseAssumption}</p>
            </div>

            <div className="space-y-6">
              <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-[0_1px_2px_rgba(20,20,15,0.04)]">
                <h3 className="text-lg font-semibold tracking-tight">Monthly Operations</h3>
                <dl className="mt-5 space-y-4 text-sm">
                  <MoneyLine label="Payroll" valueCents={summary.monthlyPayrollCents} />
                  <MoneyLine label="Recurring non-salary expenses" valueCents={summary.monthlyRecurringExpensesCents} />
                  <div className="border-t border-neutral-200 pt-4">
                    <MoneyLine label="Monthly overhead" valueCents={summary.monthlyOverheadCents} strong />
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-[0_1px_2px_rgba(20,20,15,0.04)]">
                <h3 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
                  <PiggyBank size={18} className="text-neutral-400" />
                  Protected Money
                </h3>
                <dl className="mt-5 space-y-4 text-sm">
                  <MoneyLine label="Operating reserve" valueCents={summary.operatingReserveCents} />
                  <MoneyLine label="Committed project costs" valueCents={summary.committedProjectCostsCents} />
                  <div className="border-t border-neutral-200 pt-4">
                    <MoneyLine label="Total protected money" valueCents={summary.protectedMoneyCents} strong />
                  </div>
                </dl>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-[0_1px_2px_rgba(20,20,15,0.04)]">
            <h3 className="text-lg font-semibold tracking-tight">Safe Distribution Breakdown</h3>
            <dl className="mt-5 grid gap-4 text-sm md:grid-cols-4">
              <MoneyLine label="Projected cash after 90 days" valueCents={summary.projectedCashCents} />
              <MoneyLine label="Minus operating reserve" valueCents={-summary.operatingReserveCents} />
              <MoneyLine label="Minus committed project costs" valueCents={-summary.committedProjectCostsCents} />
              <MoneyLine label="Safe to distribute" valueCents={summary.safeOwnerDistributionCents} strong />
            </dl>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-[0_1px_2px_rgba(20,20,15,0.04)]">
            <h3 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
              <History size={18} className="text-neutral-400" />
              Cash History
            </h3>
            <p className="mt-1.5 text-sm text-neutral-500">
              Current cash changes only when actual cash transactions are recorded.
            </p>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-neutral-200 text-xs font-medium uppercase tracking-[0.12em] text-neutral-400">
                  <tr>
                    <th className="py-3">Date</th>
                    <th className="py-3">Type</th>
                    <th className="py-3">Category</th>
                    <th className="py-3">Description</th>
                    <th className="py-3">Project</th>
                    <th className="py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {summary.cashTransactions.length === 0 ? (
                    <tr>
                      <td className="py-4 text-neutral-500" colSpan={6}>
                        No cash transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    summary.cashTransactions.map((transaction) => (
                      <tr key={transaction._id} className="transition hover:bg-neutral-50">
                        <td className="py-4">{formatDate(transaction.date)}</td>
                        <td className="py-4">{transaction.type}</td>
                        <td className="py-4">{transaction.category.replaceAll("_", " ")}</td>
                        <td className="py-4 font-medium">{transaction.description}</td>
                        <td className="py-4">{getCashProjectLabel(transaction.projectId)}</td>
                        <td className="py-4 text-right font-medium tabular-nums">
                          {transaction.type === "OUTFLOW" ? "-" : "+"}
                          {formatCurrency(transaction.amountCents)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}
