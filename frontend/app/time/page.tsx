"use client";

import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/DataState";
import { PageHeader } from "@/components/PageHeader";
import { formatDate } from "@/lib/currency";
import { formatMinutes } from "@/lib/duration";
import { inputClass, tableHeadClass, tableWrapClass } from "@/lib/ui";
import { timeService } from "@/services/timeService";
import type { TimeEntry } from "@/types/api";

const employeeLabel = (employee: TimeEntry["employee"]) => (typeof employee === "string" ? "Employee" : employee.name);
const projectLabel = (project: TimeEntry["project"]) => (typeof project === "string" ? "Project" : project.name);

export default function TimeReportPage() {
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const load = () =>
    timeService
      .listAll({ employee: employeeFilter || undefined, project: projectFilter || undefined, from: from || undefined, to: to || undefined })
      .then(setEntries)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const employees = useMemo(() => {
    const map = new Map<string, string>();
    entries.forEach((entry) => {
      if (typeof entry.employee !== "string") map.set(entry.employee._id, entry.employee.name);
    });
    return Array.from(map.entries());
  }, [entries]);

  const projects = useMemo(() => {
    const map = new Map<string, string>();
    entries.forEach((entry) => {
      if (typeof entry.project !== "string") map.set(entry.project._id, entry.project.name);
    });
    return Array.from(map.entries());
  }, [entries]);

  const totalMinutes = entries.reduce((sum, entry) => sum + (entry.durationMinutes ?? 0), 0);

  return (
    <AppShell>
      <PageHeader eyebrow="Audit" title="Time Tracking Management" description="Every tracked entry across the team, for review and auditing." />

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setLoading(true);
          void load();
        }}
        className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        <select value={employeeFilter} onChange={(event) => setEmployeeFilter(event.target.value)} className={inputClass}>
          <option value="">All employees</option>
          {employees.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <select value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)} className={inputClass}>
          <option value="">All projects</option>
          {projects.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <input value={from} onChange={(event) => setFrom(event.target.value)} type="date" className={inputClass} placeholder="From" />
        <div className="flex gap-2">
          <input value={to} onChange={(event) => setTo(event.target.value)} type="date" className={inputClass} placeholder="To" />
          <button className="rounded-md bg-neutral-950 px-4 py-2 text-sm font-medium text-white">Filter</button>
        </div>
      </form>

      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && !error ? (
        <>
          <div className={tableWrapClass}>
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className={tableHeadClass}>
                <tr>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {entries.length === 0 ? (
                  <tr>
                    <td className="px-4 py-6 text-neutral-500" colSpan={6}>
                      No time entries in this range.
                    </td>
                  </tr>
                ) : (
                  entries.map((entry) => (
                    <tr key={entry._id} className="transition hover:bg-neutral-50">
                      <td className="px-4 py-4 font-medium">{employeeLabel(entry.employee)}</td>
                      <td className="px-4 py-4">{projectLabel(entry.project)}</td>
                      <td className="px-4 py-4">{formatDate(entry.startedAt)}</td>
                      <td className="px-4 py-4">{entry.description || <span className="text-neutral-400">—</span>}</td>
                      <td className="px-4 py-4 tabular-nums">
                        {entry.durationMinutes !== undefined ? formatMinutes(entry.durationMinutes) : "In progress"}
                      </td>
                      <td className="px-4 py-4 text-neutral-500">{entry.source}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {entries.length > 0 ? (
            <p className="mt-3 text-sm text-neutral-500">
              Total tracked: <span className="font-medium text-neutral-950">{formatMinutes(totalMinutes)}</span> across {entries.length}{" "}
              entries.
            </p>
          ) : null}
        </>
      ) : null}
    </AppShell>
  );
}
