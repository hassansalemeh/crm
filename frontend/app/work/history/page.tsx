"use client";

import { useEffect, useState } from "react";
import { WorkShell } from "@/components/WorkShell";
import { ErrorState, LoadingState } from "@/components/DataState";
import { formatDate } from "@/lib/currency";
import { formatMinutes } from "@/lib/duration";
import { cardClass, inputClass } from "@/lib/ui";
import { timeService, type HistoryRange } from "@/services/timeService";
import type { TimeEntry } from "@/types/api";

const ranges: { value: HistoryRange; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "custom", label: "Custom" },
];

const projectLabel = (project: TimeEntry["project"]) => (typeof project === "string" ? "Project" : project.name);

export default function WorkHistoryPage() {
  const [range, setRange] = useState<HistoryRange>("week");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = (selectedRange: HistoryRange) =>
    timeService
      .getHistory(selectedRange, from || undefined, to || undefined)
      .then(setEntries)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load history"))
      .finally(() => setLoading(false));

  useEffect(() => {
    load("week");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectRange = (value: HistoryRange) => {
    setRange(value);
    if (value === "custom") return;
    setLoading(true);
    setError("");
    void load(value);
  };

  const totalMinutes = entries.reduce((sum, entry) => sum + (entry.durationMinutes ?? 0), 0);

  return (
    <WorkShell>
      <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight">My Time</h1>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {ranges.map((item) => (
          <button
            key={item.value}
            onClick={() => selectRange(item.value)}
            className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${
              range === item.value ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-300 text-neutral-600 hover:border-neutral-950"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {range === "custom" ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setLoading(true);
            setError("");
            void load("custom");
          }}
          className="mt-3 flex flex-wrap items-end gap-2"
        >
          <label className="text-sm">
            From
            <input value={from} onChange={(event) => setFrom(event.target.value)} type="date" className={`mt-1 ${inputClass}`} required />
          </label>
          <label className="text-sm">
            To
            <input value={to} onChange={(event) => setTo(event.target.value)} type="date" className={`mt-1 ${inputClass}`} required />
          </label>
          <button className="rounded-md bg-neutral-950 px-4 py-2 text-sm font-medium text-white">Apply</button>
        </form>
      ) : null}

      {error ? (
        <div className="mt-4">
          <ErrorState message={error} />
        </div>
      ) : null}
      {loading ? (
        <div className="mt-4">
          <LoadingState />
        </div>
      ) : null}

      {!loading && !error ? (
        <div className="mt-4 space-y-2">
          {entries.length === 0 ? (
            <p className="text-sm text-neutral-500">No tracked time in this range.</p>
          ) : (
            entries.map((entry) => (
              <div key={entry._id} className={cardClass}>
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium">{projectLabel(entry.project)}</p>
                  <p className="font-semibold tabular-nums">
                    {entry.durationMinutes !== undefined ? formatMinutes(entry.durationMinutes) : "In progress"}
                  </p>
                </div>
                <p className="mt-1 text-xs text-neutral-500">{formatDate(entry.startedAt)}</p>
                {entry.description ? <p className="mt-1 text-sm text-neutral-600">{entry.description}</p> : null}
              </div>
            ))
          )}
          {entries.length > 0 ? (
            <div className="flex items-center justify-between px-1 pt-2 text-sm font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatMinutes(totalMinutes)}</span>
            </div>
          ) : null}
        </div>
      ) : null}
      </div>
    </WorkShell>
  );
}
