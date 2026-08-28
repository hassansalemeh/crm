"use client";

import { AlertTriangle, Check, Play } from "lucide-react";
import { useState } from "react";
import { formatDueLabel, formatMinutes, isOverdue } from "@/lib/duration";
import { cardClass } from "@/lib/ui";
import { PriorityTag } from "@/components/PriorityTag";
import type { Task } from "@/types/api";

const projectLabel = (project: Task["project"]) => (typeof project === "string" ? "Project" : project.name);

export function TaskCard({
  task,
  onStartWork,
  startDisabled,
  starting,
  onComplete,
}: {
  task: Task;
  onStartWork?: (task: Task) => void;
  startDisabled?: boolean;
  starting?: boolean;
  onComplete?: (task: Task) => void;
}) {
  const [completing, setCompleting] = useState(false);
  const overdue = isOverdue(task.dueDate, task.status);

  const complete = () => {
    if (!onComplete || completing) return;
    setCompleting(true);
    setTimeout(() => onComplete(task), 320);
  };

  return (
    <div
      className={`group transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-[0_8px_20px_-14px_rgba(20,20,15,0.35)] ${cardClass} ${
        completing ? "-translate-y-1 scale-[0.98] opacity-0" : "opacity-100"
      }`}
    >
      <div className="flex items-start gap-3">
        {onComplete ? (
          <button
            onClick={complete}
            aria-label="Mark task complete"
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${
              completing ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-300 text-transparent hover:border-neutral-950"
            }`}
          >
            <Check size={12} strokeWidth={3} />
          </button>
        ) : null}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className={`leading-snug font-semibold tracking-tight ${completing ? "line-through decoration-2" : ""}`}>{task.title}</p>
              <p className="mt-1 truncate text-sm text-neutral-500">{projectLabel(task.project)}</p>
            </div>
            <span className="shrink-0">
              <PriorityTag priority={task.priority} />
            </span>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${overdue ? "text-neutral-950" : "text-neutral-500"}`}>
              {overdue ? <AlertTriangle size={13} /> : null}
              {formatDueLabel(task.dueDate)}
            </span>
            {task.estimatedMinutes ? (
              <span className="text-xs text-neutral-400">Est. {formatMinutes(task.estimatedMinutes)}</span>
            ) : null}
          </div>

          {onStartWork ? (
            <button
              onClick={() => onStartWork(task)}
              disabled={startDisabled}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-neutral-950 px-4 py-2.5 text-sm font-semibold text-white transition group-hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Play size={14} fill="currentColor" />
              {starting ? "Starting..." : "Start Work"}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
