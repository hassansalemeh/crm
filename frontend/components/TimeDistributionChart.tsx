"use client";

import { useState } from "react";
import { formatMinutes } from "@/lib/duration";
import type { MyProjectSummaryRow } from "@/types/api";

const RAMP = ["#171717", "#404040", "#666666", "#8c8c8c", "#b3b3b3", "#d1d1d1"];

const SIZE = 176;
const CENTER = SIZE / 2;
const RADIUS = 68;
const STROKE = 26;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP_PX = 3;

export function TimeDistributionChart({ rows }: { rows: MyProjectSummaryRow[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const totalMinutes = rows.reduce((sum, row) => sum + row.totalMinutes, 0);

  if (rows.length === 0 || totalMinutes === 0) {
    return <p className="text-sm text-neutral-500">No tracked time in this period yet.</p>;
  }

  type Segment = MyProjectSummaryRow & { color: string; length: number; offset: number };
  const { segments } = rows.reduce<{ cumulative: number; segments: Segment[] }>(
    (acc, row, index) => {
      const rawLength = (row.percentage / 100) * CIRCUMFERENCE;
      const length = Math.max(0, rawLength - GAP_PX);
      const segment: Segment = { ...row, color: RAMP[index % RAMP.length], length, offset: -acc.cumulative };
      return { cumulative: acc.cumulative + rawLength, segments: [...acc.segments, segment] };
    },
    { cumulative: 0, segments: [] },
  );

  const active = hovered !== null ? segments[hovered] : null;

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative shrink-0" style={{ width: SIZE, height: SIZE }}>
        <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="-rotate-90">
          <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="none" stroke="#ececea" strokeWidth={STROKE} />
          {segments.map((segment, index) => (
            <circle
              key={segment.projectId}
              cx={CENTER}
              cy={CENTER}
              r={RADIUS}
              fill="none"
              stroke={segment.color}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={`${segment.length} ${CIRCUMFERENCE - segment.length}`}
              strokeDashoffset={segment.offset}
              className="cursor-pointer transition-opacity duration-150"
              style={{ opacity: hovered === null || hovered === index ? 1 : 0.35 }}
              onMouseEnter={() => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-2xl font-semibold tracking-tight">{formatMinutes(active ? active.totalMinutes : totalMinutes)}</p>
          <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-400">
            {active ? active.projectName : "Total"}
          </p>
        </div>
      </div>

      <div className="w-full min-w-0 space-y-1.5">
        {segments.map((segment, index) => (
          <div
            key={segment.projectId}
            onMouseEnter={() => setHovered(index)}
            onMouseLeave={() => setHovered(null)}
            className={`flex cursor-default items-center justify-between gap-3 rounded-md px-2 py-1.5 text-sm transition ${
              hovered === index ? "bg-neutral-100" : ""
            }`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: segment.color }} />
              <span className="truncate">{segment.projectName}</span>
            </span>
            <span className="flex shrink-0 items-center gap-2 tabular-nums text-neutral-500">
              <span className="font-medium text-neutral-950">{formatMinutes(segment.totalMinutes)}</span>
              <span className="w-11 text-right">{segment.percentage.toFixed(0)}%</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
