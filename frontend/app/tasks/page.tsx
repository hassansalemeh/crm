"use client";

import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/DataState";
import { EmployeeCombobox } from "@/components/EmployeeCombobox";
import { PageHeader } from "@/components/PageHeader";
import { PriorityTag } from "@/components/PriorityTag";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDueLabel, isOverdue } from "@/lib/duration";
import { buttonPrimaryClass, buttonSecondaryClass, cardClass, inputClass, tableHeadClass, tableWrapClass } from "@/lib/ui";
import { employeeService } from "@/services/employeeService";
import { projectService } from "@/services/projectService";
import { taskService, type TaskFilters } from "@/services/taskService";
import type { Employee, Project, Task, TaskPriority } from "@/types/api";

const PRIORITIES: TaskPriority[] = ["LOW", "NORMAL", "HIGH", "URGENT"];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const startOfWeek = (date: Date) => {
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return startOfDay(new Date(date.getFullYear(), date.getMonth(), date.getDate() + diff));
};

const toIso = (date: Date) => date.toISOString().slice(0, 10);

const employeeLabel = (employee: Task["assignedEmployee"]) => (typeof employee === "string" ? "Employee" : employee.name);
const projectLabel = (project: Task["project"]) => (typeof project === "string" ? "Project" : project.name);

const quickFilters: { value: TaskFilters["quick"] | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "today", label: "Today" },
  { value: "overdue", label: "Overdue" },
  { value: "in-progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];

function CreateTaskForm({ projects, onCreated, onCancel }: { projects: Project[]; onCreated: () => void; onCancel: () => void }) {
  const [projectId, setProjectId] = useState(projects[0]?._id ?? "");
  const [assignedEmployee, setAssignedEmployee] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("NORMAL");
  const [estimatedHours, setEstimatedHours] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const selectedProject = projects.find((project) => project._id === projectId);
  const teamOptions = selectedProject?.assignedEmployees ?? [];

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await taskService.create({
        project: projectId,
        assignedEmployee,
        title,
        description: description || undefined,
        startDate: startDate || undefined,
        dueDate,
        priority,
        estimatedMinutes: estimatedHours ? Math.round(Number(estimatedHours) * 60) : undefined,
      });
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create task");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className={`mb-6 grid gap-3 md:grid-cols-3 ${cardClass}`}>
      <select
        value={projectId}
        onChange={(event) => {
          setProjectId(event.target.value);
          setAssignedEmployee("");
        }}
        className={inputClass}
        required
      >
        {projects.map((project) => (
          <option key={project._id} value={project._id}>
            {project.name}
          </option>
        ))}
      </select>
      <EmployeeCombobox
        value={assignedEmployee}
        onChange={setAssignedEmployee}
        placeholder="Assign to..."
        options={teamOptions.map((assignment) => {
          const employee = assignment.employee;
          const id = typeof employee === "string" ? employee : employee._id;
          const name = typeof employee === "string" ? "Employee" : employee.name;
          return { id, label: `${name} (${assignment.allocationPercentage}% planned)` };
        })}
      />
      <select value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority)} className={inputClass}>
        {PRIORITIES.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
      <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Task title" className={`md:col-span-2 ${inputClass}`} required />
      <input value={estimatedHours} onChange={(event) => setEstimatedHours(event.target.value)} type="number" step="0.5" placeholder="Estimated hours" className={inputClass} />
      <input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Description (optional)" className={`md:col-span-3 ${inputClass}`} />
      <label className="text-sm text-neutral-500">
        Start date
        <input value={startDate} onChange={(event) => setStartDate(event.target.value)} type="date" className={`mt-1 ${inputClass}`} />
      </label>
      <label className="text-sm text-neutral-500">
        Due date
        <input value={dueDate} onChange={(event) => setDueDate(event.target.value)} type="date" className={`mt-1 ${inputClass}`} required />
      </label>
      <div className="flex items-end gap-2">
        <button disabled={saving || !assignedEmployee} className={buttonPrimaryClass}>
          <Plus size={14} />
          {saving ? "Adding..." : "Add task"}
        </button>
        <button type="button" onClick={onCancel} className={buttonSecondaryClass}>
          Cancel
        </button>
      </div>
      {error ? <p className="text-sm text-neutral-950 md:col-span-3">{error}</p> : null}
    </form>
  );
}

export default function TasksPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [weekTasks, setWeekTasks] = useState<Task[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const [quick, setQuick] = useState<TaskFilters["quick"] | "all">("all");
  const [projectFilter, setProjectFilter] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");

  const weekStart = useMemo(() => startOfWeek(new Date()), []);
  const weekEnd = useMemo(() => new Date(weekStart.getTime() + 5 * 24 * 60 * 60 * 1000 - 1), [weekStart]);

  const loadAll = () =>
    Promise.all([
      projectService.list(),
      employeeService.list(),
      taskService.list({ dueFrom: toIso(weekStart), dueTo: toIso(weekEnd) }),
      taskService.list({
        quick: quick === "all" ? undefined : quick,
        project: projectFilter || undefined,
        employee: employeeFilter || undefined,
      }),
    ]).then(([projectList, employeeList, weekList, filteredList]) => {
      setProjects(projectList);
      setEmployees(employeeList);
      setWeekTasks(weekList);
      setTasks(filteredList);
    });

  useEffect(() => {
    loadAll()
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load tasks"))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyFilters = () => {
    setLoading(true);
    setError("");
    loadAll()
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load tasks"))
      .finally(() => setLoading(false));
  };

  const removeTask = async (id: string) => {
    await taskService.remove(id);
    applyFilters();
  };

  const board = useMemo(() => {
    const rows = new Map<string, { name: string; days: Task[][] }>();
    for (const task of weekTasks) {
      const employee = task.assignedEmployee;
      const id = typeof employee === "string" ? employee : employee._id;
      const name = typeof employee === "string" ? "Employee" : employee.name;
      if (!rows.has(id)) rows.set(id, { name, days: [[], [], [], [], []] });
      const dueDay = startOfDay(new Date(task.dueDate));
      const dayIndex = Math.round((dueDay.getTime() - weekStart.getTime()) / (24 * 60 * 60 * 1000));
      if (dayIndex >= 0 && dayIndex < 5) rows.get(id)!.days[dayIndex].push(task);
    }
    return Array.from(rows.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [weekTasks, weekStart]);

  return (
    <AppShell>
      <PageHeader eyebrow="Planning" title="Tasks" description="Assign work, plan the week, and track what's overdue." />
      {error ? <ErrorState message={error} /> : null}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {quickFilters.map((item) => (
            <button
              key={item.value}
              onClick={() => setQuick(item.value)}
              className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                quick === item.value ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-300 text-neutral-600 hover:border-neutral-950"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button onClick={() => setShowCreate((current) => !current)} className={buttonPrimaryClass}>
          <Plus size={16} />
          Add Task
        </button>
      </div>

      {showCreate ? (
        <CreateTaskForm
          projects={projects}
          onCancel={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            applyFilters();
          }}
        />
      ) : null}

      <div className="mb-6 flex flex-wrap gap-3">
        <select value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)} className={inputClass}>
          <option value="">All projects</option>
          {projects.map((project) => (
            <option key={project._id} value={project._id}>
              {project.name}
            </option>
          ))}
        </select>
        <select value={employeeFilter} onChange={(event) => setEmployeeFilter(event.target.value)} className={inputClass}>
          <option value="">All employees</option>
          {employees.map((employee) => (
            <option key={employee._id} value={employee._id}>
              {employee.name}
            </option>
          ))}
        </select>
        <button onClick={applyFilters} className={buttonSecondaryClass}>
          Apply
        </button>
      </div>

      {loading ? <LoadingState /> : null}

      {!loading ? (
        <>
          <section className={`${cardClass} overflow-x-auto`}>
            <h3 className="text-lg font-semibold tracking-tight">This Week</h3>
            {board.length === 0 ? (
              <p className="mt-4 text-sm text-neutral-500">No tasks scheduled this week.</p>
            ) : (
              <>
                <div className="mt-5 hidden min-w-[720px] md:block">
                  <div className="grid grid-cols-[140px_repeat(5,1fr)] gap-2">
                    <div />
                    {WEEKDAYS.map((day) => (
                      <div key={day} className="text-center text-xs font-medium uppercase tracking-[0.12em] text-neutral-400">
                        {day}
                      </div>
                    ))}
                    {board.map((row) => (
                      <div key={row.name} className="contents">
                        <div className="flex items-center text-sm font-medium">{row.name}</div>
                        {row.days.map((dayTasks, index) => (
                          <div key={index} className="min-h-[64px] space-y-1 rounded-md border border-neutral-100 bg-neutral-50/60 p-1.5">
                            {dayTasks.map((task) => (
                              <div key={task._id} className="rounded border border-neutral-200 bg-white px-2 py-1 text-xs">
                                <p className="truncate font-medium">{task.title}</p>
                                <p className="truncate text-neutral-400">{projectLabel(task.project)}</p>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 space-y-4 md:hidden">
                  {WEEKDAYS.map((day, index) => {
                    const dayTasks = board.flatMap((row) => row.days[index].map((task) => ({ ...task, employeeName: row.name })));
                    if (dayTasks.length === 0) return null;
                    return (
                      <div key={day}>
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-400">{day}</p>
                        <div className="mt-2 space-y-1.5">
                          {dayTasks.map((task) => (
                            <div key={task._id} className="flex items-center justify-between rounded-md border border-neutral-200 px-3 py-2 text-sm">
                              <span>
                                <span className="font-medium">{(task as Task & { employeeName: string }).employeeName}</span> — {task.title}
                              </span>
                              <PriorityTag priority={task.priority} />
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>

          <div className={`mt-6 ${tableWrapClass}`}>
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className={tableHeadClass}>
                <tr>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Due</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {tasks.length === 0 ? (
                  <tr>
                    <td className="px-4 py-6 text-neutral-500" colSpan={7}>
                      No tasks match this filter.
                    </td>
                  </tr>
                ) : (
                  tasks.map((task) => (
                    <tr key={task._id} className="transition hover:bg-neutral-50">
                      <td className="px-4 py-4 font-medium">{task.title}</td>
                      <td className="px-4 py-4">{projectLabel(task.project)}</td>
                      <td className="px-4 py-4">{employeeLabel(task.assignedEmployee)}</td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center gap-1.5 ${isOverdue(task.dueDate, task.status) ? "font-medium text-neutral-950" : ""}`}>
                          {isOverdue(task.dueDate, task.status) ? <AlertTriangle size={13} /> : null}
                          {formatDueLabel(task.dueDate)}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <PriorityTag priority={task.priority} />
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge status={task.status} />
                      </td>
                      <td className="px-4 py-4">
                        <button onClick={() => removeTask(task._id)} className="text-neutral-400 transition hover:text-neutral-950">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </AppShell>
  );
}
