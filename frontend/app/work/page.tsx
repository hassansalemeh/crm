"use client";

import { AlertTriangle, CalendarClock, CalendarDays, CalendarRange, CheckCircle2, ListTodo, Plus, Square, Trophy, Zap } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { WorkShell } from "@/components/WorkShell";
import { ErrorState, LoadingState } from "@/components/DataState";
import { TaskCard } from "@/components/TaskCard";
import { TimeDistributionChart } from "@/components/TimeDistributionChart";
import { formatElapsed, formatMinutes } from "@/lib/duration";
import { buttonPrimaryClass, buttonSecondaryClass, cardClass, inputClass } from "@/lib/ui";
import { authService } from "@/services/authService";
import { taskService } from "@/services/taskService";
import { timeService, type HistoryRange } from "@/services/timeService";
import type { MyProjectSummaryRow, MyTaskAnalytics, Task, TimeEntry, WorkProject } from "@/types/api";

const projectLabel = (project: TimeEntry["project"]) => (typeof project === "string" ? "Project" : project.name);
const taskTitle = (task: TimeEntry["task"]) => (task && typeof task !== "string" ? task.title : undefined);

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

const toLocalDateInput = (date: Date) => {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const toLocalTimeInput = (date: Date) => {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const chartRanges: { value: HistoryRange; label: string }[] = [
  { value: "week", label: "This Week" },
  { value: "month", label: "This Month" },
  { value: "quarter", label: "Last 3 Months" },
];

function TaskSection({
  title,
  tasks,
  emphasis,
  onStartWork,
  startingTaskId,
  hasActiveTimer,
  onComplete,
}: {
  title: string;
  tasks: Task[];
  emphasis?: boolean;
  onStartWork: (task: Task) => void;
  startingTaskId: string | null;
  hasActiveTimer: boolean;
  onComplete: (task: Task) => void;
}) {
  if (tasks.length === 0) return null;
  return (
    <section className="mt-6">
      <h2
        className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] ${
          emphasis ? "text-neutral-950" : "text-neutral-400"
        }`}
      >
        {emphasis ? <AlertTriangle size={13} /> : null}
        {title}
      </h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {tasks.map((task) => (
          <TaskCard
            key={task._id}
            task={task}
            onStartWork={onStartWork}
            starting={startingTaskId === task._id}
            startDisabled={hasActiveTimer || startingTaskId !== null}
            onComplete={onComplete}
          />
        ))}
      </div>
    </section>
  );
}

function ManualEntryForm({ projects, onAdded, onCancel }: { projects: WorkProject[]; onAdded: () => void; onCancel: () => void }) {
  const now = new Date();
  const [project, setProject] = useState(projects[0]?._id ?? "");
  const [date, setDate] = useState(toLocalDateInput(now));
  const [startTime, setStartTime] = useState(toLocalTimeInput(now));
  const [endTime, setEndTime] = useState(toLocalTimeInput(now));
  const [description, setDescription] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await timeService.addManual({
        project,
        startedAt: new Date(`${date}T${startTime}`).toISOString(),
        endedAt: new Date(`${date}T${endTime}`).toISOString(),
        description: description || undefined,
        note: note || undefined,
      });
      onAdded();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add entry");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className={`mt-4 space-y-3 ${cardClass}`}>
      <select value={project} onChange={(event) => setProject(event.target.value)} className={inputClass} required>
        {projects.map((item) => (
          <option key={item._id} value={item._id}>
            {item.name}
          </option>
        ))}
      </select>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <input value={date} onChange={(event) => setDate(event.target.value)} type="date" className={inputClass} required />
        <input value={startTime} onChange={(event) => setStartTime(event.target.value)} type="time" className={inputClass} required />
        <input value={endTime} onChange={(event) => setEndTime(event.target.value)} type="time" className={inputClass} required />
      </div>
      <input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Description" className={inputClass} />
      <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Note (optional)" className={inputClass} />
      {error ? <p className="text-sm text-neutral-950">{error}</p> : null}
      <div className="flex gap-2">
        <button disabled={saving} className={buttonPrimaryClass}>
          {saving ? "Saving..." : "Save entry"}
        </button>
        <button type="button" onClick={onCancel} className={buttonSecondaryClass}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function WorkPage() {
  const [employeeName, setEmployeeName] = useState("");
  const [projects, setProjects] = useState<WorkProject[]>([]);
  const [active, setActive] = useState<TimeEntry | null>(null);
  const [todayEntries, setTodayEntries] = useState<TimeEntry[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [analytics, setAnalytics] = useState<MyTaskAnalytics | null>(null);
  const [weekMinutes, setWeekMinutes] = useState(0);
  const [monthMinutes, setMonthMinutes] = useState(0);
  const [chartRange, setChartRange] = useState<HistoryRange>("month");
  const [chartRows, setChartRows] = useState<MyProjectSummaryRow[]>([]);
  const [chartLoading, setChartLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [startingTaskId, setStartingTaskId] = useState<string | null>(null);
  const [stopping, setStopping] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    Promise.all([
      authService.me(),
      timeService.getActiveTimer(),
      timeService.getToday(),
      taskService.getMy(),
      taskService.getMyAnalytics(),
      timeService.getMyProjects(),
      timeService.getMyProjectSummary("week"),
      timeService.getMyProjectSummary("month"),
    ]).then(([me, activeTimer, today, myTasks, myAnalytics, myProjects, week, month]) => {
      setEmployeeName(me.user.name);
      setActive(activeTimer);
      setTodayEntries(today.entries);
      setTasks(myTasks);
      setAnalytics(myAnalytics);
      setProjects(myProjects);
      setWeekMinutes(week.reduce((sum, row) => sum + row.totalMinutes, 0));
      setMonthMinutes(month.reduce((sum, row) => sum + row.totalMinutes, 0));
      setChartRows(month);
    })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!active) return;
    const tick = () => setElapsedSeconds(Math.floor((Date.now() - new Date(active.startedAt).getTime()) / 1000));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [active]);

  const refreshAfterTimerChange = () =>
    Promise.all([taskService.getMy(), timeService.getToday()]).then(([myTasks, today]) => {
      setTasks(myTasks);
      setTodayEntries(today.entries);
    });

  const startFromTask = async (task: Task) => {
    setError("");
    setStartingTaskId(task._id);
    try {
      const entry = await timeService.startTimer({ task: task._id });
      setActive(entry);
      await refreshAfterTimerChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start timer");
    } finally {
      setStartingTaskId(null);
    }
  };

  const stopTimer = async () => {
    setStopping(true);
    setError("");
    try {
      await timeService.stopTimer();
      setActive(null);
      await refreshAfterTimerChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not stop timer");
    } finally {
      setStopping(false);
    }
  };

  const completeTask = async (task: Task) => {
    try {
      await taskService.updateStatus(task._id, "COMPLETED");
      setTasks((current) => current.filter((item) => item._id !== task._id));
      const myAnalytics = await taskService.getMyAnalytics();
      setAnalytics(myAnalytics);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update task");
    }
  };

  const changeChartRange = (range: HistoryRange) => {
    setChartRange(range);
    setChartLoading(true);
    timeService
      .getMyProjectSummary(range)
      .then(setChartRows)
      .finally(() => setChartLoading(false));
  };

  const buckets = useMemo(() => {
    const today = startOfDay(new Date());
    const weekEnd = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    const overdue: Task[] = [];
    const dueToday: Task[] = [];
    const dueThisWeek: Task[] = [];
    const upcoming: Task[] = [];

    for (const task of tasks) {
      const due = startOfDay(new Date(task.dueDate));
      if (due.getTime() < today.getTime()) overdue.push(task);
      else if (due.getTime() === today.getTime()) dueToday.push(task);
      else if (due.getTime() < weekEnd.getTime()) dueThisWeek.push(task);
      else upcoming.push(task);
    }

    return { overdue, dueToday, dueThisWeek, upcoming };
  }, [tasks]);

  const completedTodayEntries = useMemo(() => todayEntries.filter((entry) => entry.durationMinutes !== undefined), [todayEntries]);
  const completedMinutesToday = completedTodayEntries.reduce((sum, entry) => sum + (entry.durationMinutes ?? 0), 0);
  const totalMinutesToday = completedMinutesToday + (active ? Math.floor(elapsedSeconds / 60) : 0);
  const activeTaskCount = buckets.overdue.length + buckets.dueToday.length;

  if (loading) {
    return (
      <WorkShell>
        <LoadingState />
      </WorkShell>
    );
  }

  return (
    <WorkShell>
      <div className="lg:grid lg:grid-cols-[1fr_320px] lg:items-start lg:gap-8">
      <div className="min-w-0">
      <h1 className="text-2xl font-semibold tracking-tight">
        {getGreeting()}, {employeeName}
      </h1>
      <p className="mt-1 text-sm text-neutral-500">
        {activeTaskCount > 0
          ? `${activeTaskCount} task${activeTaskCount === 1 ? "" : "s"} on your plate today · ${formatMinutes(totalMinutesToday)} tracked so far`
          : `All caught up for today · ${formatMinutes(totalMinutesToday)} tracked so far`}
      </p>

      {error ? (
        <div className="mt-4">
          <ErrorState message={error} />
        </div>
      ) : null}

      {active ? (
        <section className="mt-5 overflow-hidden rounded-xl border-2 border-neutral-950 bg-white shadow-[0_8px_24px_-12px_rgba(20,20,15,0.35)]">
          <div className="flex flex-col items-center gap-6 p-6 text-center sm:flex-row sm:justify-between sm:p-8 sm:text-left">
            <div>
              <div className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-neutral-400 sm:justify-start">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-neutral-950" />
                Currently working
              </div>
              <p className="mt-2 text-xl font-semibold tracking-tight">{taskTitle(active.task) ?? active.description ?? "Untitled work"}</p>
              <p className="mt-1 text-sm text-neutral-500">{projectLabel(active.project)}</p>
            </div>
            <div className="flex flex-col items-center gap-4 sm:items-end">
              <p className="font-mono text-5xl font-semibold tabular-nums tracking-tight">{formatElapsed(elapsedSeconds)}</p>
              <button
                onClick={stopTimer}
                disabled={stopping}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-neutral-950 px-8 py-3.5 text-base font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-50"
              >
                <Square size={18} fill="currentColor" />
                {stopping ? "Stopping..." : "STOP"}
              </button>
            </div>
          </div>
        </section>
      ) : null}

      <TaskSection
        title="Overdue"
        tasks={buckets.overdue}
        emphasis
        onStartWork={startFromTask}
        startingTaskId={startingTaskId}
        hasActiveTimer={Boolean(active)}
        onComplete={completeTask}
      />
      <TaskSection
        title="Today"
        tasks={buckets.dueToday}
        onStartWork={startFromTask}
        startingTaskId={startingTaskId}
        hasActiveTimer={Boolean(active)}
        onComplete={completeTask}
      />
      <TaskSection
        title="This Week"
        tasks={buckets.dueThisWeek}
        onStartWork={startFromTask}
        startingTaskId={startingTaskId}
        hasActiveTimer={Boolean(active)}
        onComplete={completeTask}
      />
      <TaskSection
        title="Upcoming"
        tasks={buckets.upcoming}
        onStartWork={startFromTask}
        startingTaskId={startingTaskId}
        hasActiveTimer={Boolean(active)}
        onComplete={completeTask}
      />

      {tasks.length === 0 ? (
        <div className={`mt-6 flex flex-col items-center gap-2 py-8 text-center ${cardClass}`}>
          <ListTodo size={28} className="text-neutral-300" />
          <p className="text-sm font-medium text-neutral-700">No tasks assigned right now</p>
          <p className="text-sm text-neutral-500">You&apos;re all clear — check back once management assigns something.</p>
        </div>
      ) : null}

      {!showManual ? (
        <button onClick={() => setShowManual(true)} className={`mt-6 w-full ${buttonSecondaryClass}`}>
          <Plus size={14} />
          Add time manually
        </button>
      ) : (
        <ManualEntryForm
          projects={projects}
          onCancel={() => setShowManual(false)}
          onAdded={async () => {
            setShowManual(false);
            const today = await timeService.getToday();
            setTodayEntries(today.entries);
          }}
        />
      )}
      </div>

      <aside className="mt-10 space-y-4 lg:sticky lg:top-24 lg:mt-0">
        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-400">My Work</h2>

        <div className="grid grid-cols-2 gap-3">
          <div className={cardClass}>
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.12em] text-neutral-400">Today</p>
              <CalendarClock size={15} className="text-neutral-300" />
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight">{formatMinutes(totalMinutesToday)}</p>
          </div>
          <div className={cardClass}>
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.12em] text-neutral-400">This week</p>
              <CalendarDays size={15} className="text-neutral-300" />
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight">{formatMinutes(weekMinutes)}</p>
          </div>
          <div className={cardClass}>
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.12em] text-neutral-400">This month</p>
              <CalendarRange size={15} className="text-neutral-300" />
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight">{formatMinutes(monthMinutes)}</p>
          </div>
          <div className={cardClass}>
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.12em] text-neutral-400">Completed</p>
              <Trophy size={15} className="text-neutral-300" />
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight">{analytics?.tasksCompletedThisMonth ?? 0}</p>
          </div>
        </div>

        {analytics ? (
          <div className={cardClass}>
            <div className="flex items-center justify-between text-sm">
              <span className="inline-flex items-center gap-1.5 text-neutral-500">
                <Zap size={13} className="text-neutral-400" />
                In progress
              </span>
              <span className="font-semibold tabular-nums">{analytics.tasksInProgress}</span>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-neutral-100 pt-2 text-sm">
              <span className={`inline-flex items-center gap-1.5 ${analytics.tasksOverdue > 0 ? "font-medium text-neutral-950" : "text-neutral-500"}`}>
                {analytics.tasksOverdue > 0 ? <AlertTriangle size={13} /> : <CheckCircle2 size={13} className="text-neutral-400" />}
                {analytics.tasksOverdue > 0 ? "Overdue" : "Nothing overdue"}
              </span>
              {analytics.tasksOverdue > 0 ? <span className="font-semibold tabular-nums text-neutral-950">{analytics.tasksOverdue}</span> : null}
            </div>
          </div>
        ) : null}

        <div className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold tracking-tight">My Time by Project</h3>
          </div>
          <div className="mt-3 flex flex-wrap gap-1">
            {chartRanges.map((item) => (
              <button
                key={item.value}
                onClick={() => changeChartRange(item.value)}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                  chartRange === item.value
                    ? "border-neutral-950 bg-neutral-950 text-white"
                    : "border-neutral-300 text-neutral-600 hover:border-neutral-950"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className={`mt-5 transition-opacity ${chartLoading ? "opacity-40" : "opacity-100"}`}>
            <TimeDistributionChart rows={chartRows} />
          </div>
        </div>
      </aside>
      </div>
    </WorkShell>
  );
}
