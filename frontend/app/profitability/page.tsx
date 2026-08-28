"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/DataState";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency } from "@/lib/currency";
import { formatMinutes } from "@/lib/duration";
import { tableHeadClass, tableWrapClass } from "@/lib/ui";
import { projectService } from "@/services/projectService";
import type { ProjectProfitabilitySummary } from "@/types/api";

export default function ProfitabilityPage() {
  const [projects, setProjects] = useState<ProjectProfitabilitySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    projectService
      .getProfitabilitySummary()
      .then(setProjects)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <PageHeader
        eyebrow="Did each project make money?"
        title="Project Profitability"
        description="Fee minus actual labor cost minus direct project expenses — contribution before company overhead."
      />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && !error ? (
        <div className={tableWrapClass}>
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Fee</th>
                <th className="px-4 py-3">Tracked Hours</th>
                <th className="px-4 py-3">Labor Cost</th>
                <th className="px-4 py-3">Direct Expenses</th>
                <th className="px-4 py-3">Contribution</th>
                <th className="px-4 py-3">Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {projects.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-neutral-500" colSpan={8}>
                    No projects yet.
                  </td>
                </tr>
              ) : (
                projects.map((project) => (
                  <tr key={project.projectId} className="transition hover:bg-neutral-50">
                    <td className="px-4 py-4 font-medium">
                      <Link href={`/projects/${project.projectId}`} className="hover:underline">
                        {project.name}
                      </Link>
                      <span className="mt-1 block text-xs font-normal text-neutral-500">{project.clientName}</span>
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={project.status} />
                    </td>
                    <td className="px-4 py-4 tabular-nums">{formatCurrency(project.feeCents)}</td>
                    <td className="px-4 py-4 tabular-nums">{formatMinutes(project.totalTrackedMinutes)}</td>
                    <td className="px-4 py-4 tabular-nums">{formatCurrency(project.totalLaborCostCents)}</td>
                    <td className="px-4 py-4 tabular-nums">{formatCurrency(project.directExpensesCents)}</td>
                    <td className="px-4 py-4 font-medium tabular-nums">{formatCurrency(project.projectContributionCents)}</td>
                    <td className="px-4 py-4 tabular-nums">{project.contributionMarginPercentage.toFixed(1)}%</td>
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
