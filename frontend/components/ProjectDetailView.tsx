"use client";

import { AlertTriangle, CheckSquare, Clock, Gauge, ListTodo, Plus, Timer, Trash2, Users } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { ErrorState, LoadingState } from "@/components/DataState";
import { EmployeeCombobox } from "@/components/EmployeeCombobox";
import { PageHeader } from "@/components/PageHeader";
import { PriorityTag } from "@/components/PriorityTag";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency, formatDate } from "@/lib/currency";
import { formatDueLabel, formatMinutes, isOverdue } from "@/lib/duration";
import { buttonPrimaryClass, cardClass, inputClass, tableHeadClass } from "@/lib/ui";
import { employeeService } from "@/services/employeeService";
import { projectExpenseService } from "@/services/projectExpenseService";
import { projectService } from "@/services/projectService";
import { taskService } from "@/services/taskService";
import type { Employee, Project, ProjectExpense, ProjectProfitability, ProjectTaskPerformance, Task, TaskPriority, TaskStatus } from "@/types/api";

const getEmployeeLabel = (employee: Employee | string) =>
  typeof employee === "string" ? "Assigned employee" : `${employee.name} · ${employee.position}`;

const PROJECT_STATUSES: Project["status"][] = ["WAITING_PAYMENT", "PLANNED", "IN_PROGRESS", "ON_HOLD", "COMPLETED", "CANCELLED"];

const EXPENSE_CATEGORIES: ProjectExpense["category"][] = [
  "EXTERNAL_RENDERING",
  "PRINTING",
  "TRANSPORT",
  "CONSULTANT",
  "MATERIALS",
  "OTHER",
];

function ProjectExpenseForm({ projectId, onAdded }: { projectId: string; onAdded: () => void }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<ProjectExpense["category"]>("OTHER");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await projectExpenseService.create(projectId, {
        name,
        category,
        amountCents: Math.round(Number(amount || 0) * 100),
        date,
      });
      setName("");
      setAmount("");
      onAdded();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add expense");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
      <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Expense name" className={inputClass} required />
      <select value={category} onChange={(event) => setCategory(event.target.value as ProjectExpense["category"])} className={inputClass}>
        {EXPENSE_CATEGORIES.map((item) => (
          <option key={item} value={item}>
            {item.replaceAll("_", " ")}
          </option>
        ))}
      </select>
      <input value={amount} onChange={(event) => setAmount(event.target.value)} type="number" placeholder="Amount" className={inputClass} required />
      <input value={date} onChange={(event) => setDate(event.target.value)} type="date" className={inputClass} required />
      <button disabled={saving} className={buttonPrimaryClass}>
        <Plus size={14} />
        Add
      </button>
      {error ? <p className="text-sm text-neutral-950 sm:col-span-2 lg:col-span-5">{error}</p> : null}
    </form>
  );
}

const TASK_PRIORITIES: TaskPriority[] = ["LOW", "NORMAL", "HIGH", "URGENT"];
const TASK_STATUSES: TaskStatus[] = ["TODO", "IN_PROGRESS", "COMPLETED", "CANCELLED"];

function ProjectTaskForm({ project, onCreated }: { project: Project; onCreated: () => void }) {
  const [assignedEmployee, setAssignedEmployee] = useState("");
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("NORMAL");
  const [estimatedHours, setEstimatedHours] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await taskService.create({
        project: project._id,
        assignedEmployee,
        title,
        dueDate,
        priority,
        estimatedMinutes: estimatedHours ? Math.round(Number(estimatedHours) * 60) : undefined,
      });
      setTitle("");
      setDueDate("");
      setEstimatedHours("");
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add task");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
      <div className="sm:col-span-2">
        <EmployeeCombobox
          value={assignedEmployee}
          onChange={setAssignedEmployee}
          placeholder="Assign to..."
          options={project.assignedEmployees.map((assignment) => {
            const employee = assignment.employee;
            const id = typeof employee === "string" ? employee : employee._id;
            const name = typeof employee === "string" ? "Employee" : employee.name;
            return { id, label: name };
          })}
        />
      </div>
      <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Task title" className={`sm:col-span-2 ${inputClass}`} required />
      <input value={dueDate} onChange={(event) => setDueDate(event.target.value)} type="date" className={inputClass} required />
      <select value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority)} className={inputClass}>
        {TASK_PRIORITIES.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
      <input value={estimatedHours} onChange={(event) => setEstimatedHours(event.target.value)} type="number" step="0.5" placeholder="Est. hours" className={inputClass} />
      <button disabled={saving || !assignedEmployee} className={`${buttonPrimaryClass} sm:col-span-1`}>
        <Plus size={14} />
        Add
      </button>
      {error ? <p className="text-sm text-neutral-950 sm:col-span-2 lg:col-span-6">{error}</p> : null}
    </form>
  );
}

function AddTeamMemberForm({
  employees,
  assignedEmployeeIds,
  onAdd,
}: {
  employees: Employee[];
  assignedEmployeeIds: string[];
  onAdd: (employeeId: string) => Promise<void>;
}) {
  const [employeeId, setEmployeeId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const options = employees
    .filter((employee) => !assignedEmployeeIds.includes(employee._id))
    .map((employee) => ({ id: employee._id, label: `${employee.name} · ${employee.position}` }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onAdd(employeeId);
      setEmployeeId("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add team member");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-4 flex flex-wrap items-start gap-2 border-t border-neutral-100 pt-4">
      <div className="min-w-[180px] flex-1">
        <EmployeeCombobox value={employeeId} onChange={setEmployeeId} placeholder="Add employee to team..." options={options} />
      </div>
      <button disabled={saving || !employeeId} className={buttonPrimaryClass}>
        <Plus size={14} />
        Add
      </button>
      {error ? <p className="w-full text-sm text-neutral-950">{error}</p> : null}
    </form>
  );
}

export function ProjectDetailView({ id }: { id: string }) {
  const [project, setProject] = useState<Project | null>(null);
  const [profitability, setProfitability] = useState<ProjectProfitability | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskPerformance, setTaskPerformance] = useState<ProjectTaskPerformance[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [error, setError] = useState("");

  const loadProfitability = () => projectService.getProfitability(id).then(setProfitability).catch(() => undefined);
  const loadTasks = () =>
    Promise.all([projectService.getTasks(id), projectService.getTaskPerformance(id)]).then(([taskList, performance]) => {
      setTasks(taskList);
      setTaskPerformance(performance);
    });

  useEffect(() => {
    projectService.get(id).then(setProject).catch((err) => setError(err.message));
    loadProfitability();
    loadTasks();
    employeeService.list().then(setEmployees).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const updateTeam = async (assignments: { employee: string; allocationPercentage: number }[]) => {
    await projectService.update(id, { assignedEmployees: assignments });
    const refreshed = await projectService.get(id);
    setProject(refreshed);
  };

  const addTeamMember = async (employeeId: string) => {
    const current = (project?.assignedEmployees ?? []).map((assignment) => ({
      employee: typeof assignment.employee === "string" ? assignment.employee : assignment.employee._id,
      allocationPercentage: assignment.allocationPercentage,
    }));
    await updateTeam([...current, { employee: employeeId, allocationPercentage: 100 }]);
  };

  const removeTeamMember = async (employeeId: string) => {
    const current = (project?.assignedEmployees ?? [])
      .map((assignment) => ({
        employee: typeof assignment.employee === "string" ? assignment.employee : assignment.employee._id,
        allocationPercentage: assignment.allocationPercentage,
      }))
      .filter((assignment) => assignment.employee !== employeeId);
    await updateTeam(current);
  };

  const updateStatus = async (status: Project["status"]) => {
    await projectService.update(id, { status });
    const refreshed = await projectService.get(id);
    setProject(refreshed);
  };

  const removeExpense = async (expenseId: string) => {
    await projectExpenseService.remove(id, expenseId);
    await loadProfitability();
  };

  const changeTaskStatus = async (taskId: string, status: TaskStatus) => {
    await taskService.updateStatus(taskId, status);
    await loadTasks();
  };

  const removeTask = async (taskId: string) => {
    await taskService.remove(taskId);
    await Promise.all([loadTasks(), loadProfitability()]);
  };

  return (
    <AppShell>
      {error ? <ErrorState message={error} /> : null}
      {!project && !error ? <LoadingState /> : null}
      {project ? (
        <div>
          <PageHeader eyebrow={project.clientName} title={project.name} />
          {project.waitingForFirstPayment ? (
            <div className="mb-6">
              <Banner tone="warning" icon={Clock}>
                <p className="font-semibold">Waiting for first payment</p>
                <p className="mt-1 text-neutral-600">Work has not started.</p>
              </Banner>
            </div>
          ) : null}
          <div className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
            <section className={cardClass}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold tracking-tight">Project Information</h3>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600">{project.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={project.status} />
                  <select
                    value={project.status}
                    onChange={(event) => updateStatus(event.target.value as Project["status"])}
                    className="rounded-md border border-neutral-300 px-2 py-1 text-xs text-neutral-600"
                  >
                    {PROJECT_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-neutral-500">Fee</dt>
                  <dd className="mt-1 font-medium tabular-nums">{formatCurrency(project.totalFeeCents)}</dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Collected</dt>
                  <dd className="mt-1 font-medium tabular-nums">{formatCurrency(project.metrics.totalReceivedCents)}</dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Remaining balance</dt>
                  <dd className="mt-1 font-medium tabular-nums">{formatCurrency(project.metrics.remainingClientBalanceCents)}</dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Remaining cost</dt>
                  <dd className="mt-1 font-medium tabular-nums">{formatCurrency(project.estimatedRemainingCostCents)}</dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Expected completion</dt>
                  <dd className="mt-1 font-medium">{formatDate(project.expectedEndDate)}</dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Payment progress</dt>
                  <dd className="mt-1 font-medium tabular-nums">{project.metrics.paymentProgressPercentage}%</dd>
                </div>
              </dl>
            </section>

            <section className={cardClass}>
              <h3 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
                <Users size={18} className="text-neutral-400" />
                Assigned Employees
              </h3>
              <p className="mt-1.5 text-sm text-neutral-500">Contribution reflects hours actually logged by each employee, not a planned split.</p>
              <div className="mt-4 space-y-3">
                {project.assignedEmployees.length === 0 ? (
                  <p className="text-sm text-neutral-500">No one assigned yet.</p>
                ) : (
                  project.assignedEmployees.map((assignment, index) => {
                    const employee = assignment.employee;
                    const employeeId = typeof employee === "string" ? employee : employee._id;
                    const tracked = profitability?.team.find((member) => member.employeeId === employeeId);
                    return (
                      <div key={index} className="flex items-center justify-between gap-4 border-b border-neutral-100 pb-3 text-sm last:border-b-0 last:pb-0">
                        <span>{getEmployeeLabel(employee)}</span>
                        <span className="flex items-center gap-3">
                          <span className="font-medium tabular-nums">
                            {tracked ? `${tracked.actualContributionPercentage.toFixed(1)}%` : "No time logged yet"}
                          </span>
                          <button
                            onClick={() => removeTeamMember(employeeId)}
                            title="Remove from project"
                            className="text-neutral-400 transition hover:text-neutral-950"
                          >
                            <Trash2 size={14} />
                          </button>
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
              <AddTeamMemberForm
                employees={employees}
                assignedEmployeeIds={project.assignedEmployees.map((assignment) =>
                  typeof assignment.employee === "string" ? assignment.employee : assignment.employee._id,
                )}
                onAdd={addTeamMember}
              />
            </section>
          </div>

          <section className={`mt-6 ${cardClass}`}>
            <h3 className="text-lg font-semibold tracking-tight">Payment Milestones</h3>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className={tableHeadClass}>
                  <tr>
                    <th className="py-3">Milestone</th>
                    <th className="py-3">Amount</th>
                    <th className="py-3">Due</th>
                    <th className="py-3">Received</th>
                    <th className="py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {(project.payments ?? []).length === 0 ? (
                    <tr>
                      <td className="py-4 text-neutral-500" colSpan={5}>
                        No payment milestones yet.
                      </td>
                    </tr>
                  ) : (
                    (project.payments ?? []).map((payment) => (
                      <tr key={payment._id} className="transition hover:bg-neutral-50">
                        <td className="py-4 font-medium">{payment.name}</td>
                        <td className="py-4 tabular-nums">{formatCurrency(payment.amountCents)}</td>
                        <td className="py-4">{formatDate(payment.dueDate)}</td>
                        <td className="py-4">{formatDate(payment.receivedDate)}</td>
                        <td className="py-4">
                          <StatusBadge status={payment.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className={`mt-6 ${cardClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
                <ListTodo size={18} className="text-neutral-400" />
                Tasks
              </h3>
            </div>
            {project ? (
              <div className="mt-4">
                <ProjectTaskForm project={project} onCreated={loadTasks} />
              </div>
            ) : null}
            <div className="mt-5 space-y-2">
              {tasks.length === 0 ? (
                <p className="text-sm text-neutral-500">No tasks yet for this project.</p>
              ) : (
                tasks.map((task) => {
                  const employee = task.assignedEmployee;
                  const employeeName = typeof employee === "string" ? "Employee" : employee.name;
                  const overdue = isOverdue(task.dueDate, task.status);
                  return (
                    <div key={task._id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-neutral-200 px-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium">{task.title}</p>
                        <p className="text-xs text-neutral-500">
                          {employeeName} · <span className={overdue ? "font-medium text-neutral-950" : ""}>{formatDueLabel(task.dueDate)}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <PriorityTag priority={task.priority} />
                        <select
                          value={task.status}
                          onChange={(event) => changeTaskStatus(task._id, event.target.value as TaskStatus)}
                          className="rounded-md border border-neutral-300 px-2 py-1 text-xs"
                        >
                          {TASK_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status.replaceAll("_", " ")}
                            </option>
                          ))}
                        </select>
                        <button onClick={() => removeTask(task._id)} className="text-neutral-400 transition hover:text-neutral-950">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          <section className={`mt-6 ${cardClass}`}>
            <h3 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
              <CheckSquare size={18} className="text-neutral-400" />
              Task Performance
            </h3>
            <p className="mt-1.5 text-sm text-neutral-500">Estimated vs. actual tracked time per task.</p>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className={tableHeadClass}>
                  <tr>
                    <th className="py-3">Task</th>
                    <th className="py-3">Employee</th>
                    <th className="py-3">Estimated</th>
                    <th className="py-3">Actual</th>
                    <th className="py-3">Variance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {taskPerformance.length === 0 ? (
                    <tr>
                      <td className="py-4 text-neutral-500" colSpan={5}>
                        No task data yet.
                      </td>
                    </tr>
                  ) : (
                    taskPerformance.map((row) => (
                      <tr key={row.taskId} className="transition hover:bg-neutral-50">
                        <td className="py-4 font-medium">{row.title}</td>
                        <td className="py-4">{row.assignedEmployeeName ?? "—"}</td>
                        <td className="py-4 tabular-nums">{row.estimatedMinutes !== undefined ? formatMinutes(row.estimatedMinutes) : "—"}</td>
                        <td className="py-4 tabular-nums">{formatMinutes(row.actualMinutes)}</td>
                        <td className="py-4 tabular-nums">
                          {row.varianceMinutes === undefined ? (
                            "—"
                          ) : (
                            <span className={`inline-flex items-center gap-1 ${row.varianceMinutes > 0 ? "text-neutral-950" : "text-neutral-500"}`}>
                              {row.varianceMinutes > 0 ? <AlertTriangle size={12} /> : null}
                              {row.varianceMinutes > 0 ? "+" : ""}
                              {formatMinutes(Math.abs(row.varianceMinutes))}
                              {row.variancePercentage !== undefined ? ` (${row.variancePercentage > 0 ? "+" : ""}${row.variancePercentage}%)` : ""}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className={`mt-6 ${cardClass}`}>
            <h3 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
              <Timer size={18} className="text-neutral-400" />
              Time &amp; Team
            </h3>
            <p className="mt-1.5 text-sm text-neutral-500">Planned allocation vs. what actually got tracked.</p>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className={tableHeadClass}>
                  <tr>
                    <th className="py-3">Employee</th>
                    <th className="py-3">Planned Allocation</th>
                    <th className="py-3">Tracked Hours</th>
                    <th className="py-3">Actual Contribution</th>
                    <th className="py-3">Labor Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {!profitability || profitability.team.length === 0 ? (
                    <tr>
                      <td className="py-4 text-neutral-500" colSpan={5}>
                        No tracked time yet.
                      </td>
                    </tr>
                  ) : (
                    profitability.team.map((member) => (
                      <tr key={member.employeeId} className="transition hover:bg-neutral-50">
                        <td className="py-4 font-medium">{member.name}</td>
                        <td className="py-4 tabular-nums">{member.plannedAllocationPercentage}%</td>
                        <td className="py-4 tabular-nums">{formatMinutes(member.trackedMinutes)}</td>
                        <td className="py-4 tabular-nums">{member.actualContributionPercentage.toFixed(1)}%</td>
                        <td className="py-4 tabular-nums">{formatCurrency(member.laborCostCents)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className={`mt-6 ${cardClass}`}>
            <h3 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
              <Gauge size={18} className="text-neutral-400" />
              Project Profitability
            </h3>
            <p className="mt-1.5 text-sm text-neutral-500">Contribution before company overhead — not final accounting profit.</p>
            {profitability ? (
              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-500">Project fee</dt>
                  <dd className="font-medium tabular-nums">{formatCurrency(profitability.feeCents)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-500">Collected amount</dt>
                  <dd className="font-medium tabular-nums">{formatCurrency(profitability.collectedCents)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-500">Total tracked hours</dt>
                  <dd className="font-medium tabular-nums">{formatMinutes(profitability.totalTrackedMinutes)}</dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-neutral-200 pt-3">
                  <dt className="text-neutral-500">Actual labor cost</dt>
                  <dd className="font-medium tabular-nums">-{formatCurrency(profitability.totalLaborCostCents)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-500">Direct project expenses</dt>
                  <dd className="font-medium tabular-nums">-{formatCurrency(profitability.directExpensesCents)}</dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-neutral-200 pt-3">
                  <dt>Project contribution</dt>
                  <dd className="font-semibold tabular-nums">{formatCurrency(profitability.projectContributionCents)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-neutral-500">Contribution margin</dt>
                  <dd className="font-medium tabular-nums">{profitability.contributionMarginPercentage.toFixed(1)}%</dd>
                </div>
              </dl>
            ) : (
              <p className="mt-4 text-sm text-neutral-500">Calculating...</p>
            )}

            <div className="mt-6 border-t border-neutral-200 pt-5">
              <h4 className="text-sm font-semibold uppercase tracking-[0.12em] text-neutral-400">Direct Project Expenses</h4>
              <div className="mt-4 space-y-2">
                {profitability?.directExpenses.length ? (
                  profitability.directExpenses.map((expense) => (
                    <div key={expense._id} className="flex items-center justify-between gap-3 rounded-md border border-neutral-200 px-3 py-2 text-sm">
                      <div>
                        <p className="font-medium">{expense.name}</p>
                        <p className="text-xs text-neutral-500">
                          {expense.category.replaceAll("_", " ")} · {formatDate(expense.date)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="tabular-nums">{formatCurrency(expense.amountCents)}</span>
                        <button onClick={() => removeExpense(expense._id)} className="text-neutral-400 transition hover:text-neutral-950">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-neutral-500">No direct expenses recorded yet.</p>
                )}
              </div>
              <div className="mt-4">
                <ProjectExpenseForm projectId={id} onAdded={loadProfitability} />
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}
