"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/DataState";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency, formatDate } from "@/lib/currency";
import { tableHeadClass, tableWrapClass } from "@/lib/ui";
import { projectService } from "@/services/projectService";
import type { Employee, Project } from "@/types/api";

const teamName = (employee: Employee | string) => (typeof employee === "string" ? "Assigned employee" : employee.name);

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    projectService
      .list()
      .then(setProjects)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <PageHeader eyebrow="Project finances" title="Projects" description="Fees, collections, and status across every active engagement." />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && !error ? (
        <div className={tableWrapClass}>
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Fee</th>
                <th className="px-4 py-3">Collected</th>
                <th className="px-4 py-3">Remaining</th>
                <th className="px-4 py-3">Assigned Team</th>
                <th className="px-4 py-3">Expected Completion</th>
                <th className="px-4 py-3">Remaining Cost</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {projects.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-neutral-500" colSpan={9}>
                    No projects yet.
                  </td>
                </tr>
              ) : (
                projects.map((project) => (
                  <tr key={project._id} className="transition hover:bg-neutral-50">
                    <td className="px-4 py-4 font-medium">
                      <Link href={`/projects/${project.id ?? project._id}`} className="hover:underline">
                        {project.name}
                      </Link>
                    </td>
                    <td className="px-4 py-4">{project.clientName}</td>
                    <td className="px-4 py-4 tabular-nums">{formatCurrency(project.totalFeeCents)}</td>
                    <td className="px-4 py-4 tabular-nums">{formatCurrency(project.metrics.totalReceivedCents)}</td>
                    <td className="px-4 py-4 tabular-nums">{formatCurrency(project.metrics.remainingClientBalanceCents)}</td>
                    <td className="px-4 py-4">
                      {project.assignedEmployees.length > 0 ? (
                        <div className="space-y-1">
                          {project.assignedEmployees.map((assignment, index) => (
                            <div key={index}>
                              {teamName(assignment.employee)}{" "}
                              <span className="text-neutral-500">{assignment.allocationPercentage}%</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-neutral-400">None</span>
                      )}
                    </td>
                    <td className="px-4 py-4">{formatDate(project.expectedEndDate)}</td>
                    <td className="px-4 py-4 tabular-nums">{formatCurrency(project.estimatedRemainingCostCents)}</td>
                    <td className="px-4 py-4">
                      <StatusBadge status={project.status} />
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
