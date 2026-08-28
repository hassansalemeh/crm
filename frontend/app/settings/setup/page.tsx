"use client";

import { AlertTriangle, CheckCircle2, Plus, RefreshCw, Rocket, Trash2 } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { ErrorState } from "@/components/DataState";
import { PageHeader } from "@/components/PageHeader";
import { dollarsToCents, formatCurrency } from "@/lib/currency";
import { buttonPrimaryClass, buttonSecondaryClass, cardClass, inputClass } from "@/lib/ui";
import { employeeService } from "@/services/employeeService";
import { projectService } from "@/services/projectService";
import { setupService } from "@/services/setupService";
import type { Employee, Project, SetupReview } from "@/types/api";

const categories = ["RENT", "ELECTRICITY", "INTERNET", "SOFTWARE", "TRANSPORTATION", "ACCOUNTING", "OFFICE", "OTHER"];
const statuses = ["WAITING_PAYMENT", "PLANNED", "IN_PROGRESS", "ON_HOLD", "COMPLETED", "CANCELLED"];
const paymentStatuses = ["EXPECTED", "RECEIVED", "OVERDUE", "CANCELLED"];
type TeamAssignmentInput = { employee: string; allocationPercentage: string };

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-neutral-700">
      {label}
      <div className="mt-2">{children}</div>
    </label>
  );
}

export default function SetupPage() {
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [review, setReview] = useState<SetupReview | null>(null);
  const [projectTeam, setProjectTeam] = useState<TeamAssignmentInput[]>([
    { employee: "", allocationPercentage: "0" },
  ]);

  const refreshLists = async () => {
    const [employeeList, projectList] = await Promise.all([employeeService.list(), projectService.list()]);
    setEmployees(employeeList);
    setProjects(projectList);
  };

  useEffect(() => {
    Promise.all([employeeService.list(), projectService.list()])
      .then(([employeeList, projectList]) => {
        setEmployees(employeeList);
        setProjects(projectList);
      })
      .catch(() => undefined);
  }, []);

  const run = async (action: () => Promise<unknown>, success: string) => {
    setError("");
    setMessage("");
    try {
      await action();
      setMessage(success);
      await refreshLists().catch(() => undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Setup action failed");
    }
  };

  const clearDemo = () =>
    run(async () => setupService.clearDemoData(), "Demo business data cleared. Users were preserved.");

  const saveOpening = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run(
      () =>
        setupService.saveOpeningBalance({
          openingCashBalanceCents: dollarsToCents(String(form.get("openingCashBalance"))),
          openingBalanceDate: String(form.get("openingBalanceDate")),
          reserveMonths: Number(form.get("reserveMonths")),
          ownerCount: Number(form.get("ownerCount")),
        }),
      "Opening balance saved.",
    );
  };

  const addEmployee = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run(
      () =>
        setupService.addEmployee({
          name: String(form.get("name")),
          position: String(form.get("position")),
          monthlySalaryCents: dollarsToCents(String(form.get("monthlySalary"))),
          isActive: form.get("isActive") === "on",
        }),
      "Employee added.",
    );
    event.currentTarget.reset();
  };

  const addExpense = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run(
      () =>
        setupService.addExpense({
          name: String(form.get("name")),
          category: String(form.get("category")),
          amountCents: dollarsToCents(String(form.get("amount"))),
        }),
      "Recurring expense added.",
    );
    event.currentTarget.reset();
  };

  const addProject = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const assignedEmployees = projectTeam
      .filter((assignment) => assignment.employee)
      .map((assignment) => ({
        employee: assignment.employee,
        allocationPercentage: Number(assignment.allocationPercentage),
      }));
    const assignedEmployeeIds = assignedEmployees.map((assignment) => assignment.employee);

    if (new Set(assignedEmployeeIds).size !== assignedEmployeeIds.length) {
      setError("The same employee cannot be assigned twice to one project.");
      return;
    }

    if (
      assignedEmployees.some(
        (assignment) =>
          !Number.isFinite(assignment.allocationPercentage) ||
          assignment.allocationPercentage < 0 ||
          assignment.allocationPercentage > 100,
      )
    ) {
      setError("Each allocation percentage must be between 0 and 100.");
      return;
    }

    void run(
      () =>
        setupService.addProject({
          name: String(form.get("name")),
          clientName: String(form.get("clientName")),
          totalFeeCents: dollarsToCents(String(form.get("totalFee"))),
          status: String(form.get("status")),
          startDate: String(form.get("startDate") || ""),
          expectedEndDate: String(form.get("expectedEndDate") || ""),
          estimatedRemainingCostCents: dollarsToCents(String(form.get("estimatedRemainingCost"))),
          assignedEmployees,
        }),
      "Project added.",
    );
    event.currentTarget.reset();
    setProjectTeam([{ employee: "", allocationPercentage: "0" }]);
  };

  const updateProjectTeam = (index: number, update: Partial<TeamAssignmentInput>) => {
    setProjectTeam((current) =>
      current.map((assignment, assignmentIndex) =>
        assignmentIndex === index ? { ...assignment, ...update } : assignment,
      ),
    );
  };

  const addProjectTeamMember = () => {
    setProjectTeam((current) => [...current, { employee: "", allocationPercentage: "0" }]);
  };

  const removeProjectTeamMember = (index: number) => {
    setProjectTeam((current) =>
      current.length === 1 ? [{ employee: "", allocationPercentage: "0" }] : current.filter((_, i) => i !== index),
    );
  };

  const addPayment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const receivedBeforeOpeningBalanceDate = form.get("receivedBeforeOpeningBalanceDate") === "on";
    void run(
      () =>
        setupService.addPayment({
          project: String(form.get("project")),
          name: String(form.get("name")),
          amountCents: dollarsToCents(String(form.get("amount"))),
          dueDate: String(form.get("dueDate")),
          status: String(form.get("status")),
          receivedDate: String(form.get("receivedDate") || ""),
          receivedBeforeOpeningBalanceDate,
        }),
      receivedBeforeOpeningBalanceDate
        ? "Historical received payment added without a cash transaction."
        : "Payment milestone added.",
    );
    event.currentTarget.reset();
  };

  const loadReview = () =>
    run(async () => setReview(await setupService.review()), "Review refreshed.");

  const startReal = () => run(async () => setupService.startReal(), "Nextudio Control is now using real data.");

  return (
    <AppShell>
      <PageHeader eyebrow="Admin setup" title="Move From Demo To Real Data" />
      {error ? <ErrorState message={error} /> : null}
      {message ? (
        <div className="mb-6">
          <Banner tone="notice" icon={CheckCircle2}>
            {message}
          </Banner>
        </div>
      ) : null}

      <section className={`mb-6 border-2 ${cardClass}`}>
        <div className="flex items-start gap-3">
          <AlertTriangle size={20} className="mt-0.5 shrink-0" />
          <div>
            <h3 className="font-semibold">This action will remove demo business data.</h3>
            <p className="mt-1 text-sm text-neutral-600">It should only be used before entering real company data.</p>
          </div>
        </div>
        <button onClick={clearDemo} className={`mt-4 ${buttonPrimaryClass}`}>
          <Trash2 size={16} />
          Clear Demo Business Data
        </button>
      </section>

      <div className="space-y-6">
        <form onSubmit={saveOpening} className={cardClass}>
          <h3 className="text-lg font-semibold tracking-tight">Step 1 - Opening Balance</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-4">
            <Field label="Opening cash balance"><input name="openingCashBalance" type="number" className={inputClass} required /></Field>
            <Field label="Opening balance date"><input name="openingBalanceDate" type="date" className={inputClass} required /></Field>
            <Field label="Reserve months"><input name="reserveMonths" type="number" defaultValue="3" className={inputClass} required /></Field>
            <Field label="Owner count"><input name="ownerCount" type="number" defaultValue="2" className={inputClass} required /></Field>
          </div>
          <button className={`mt-4 ${buttonPrimaryClass}`}>Save opening balance</button>
        </form>

        <form onSubmit={addEmployee} className={cardClass}>
          <h3 className="text-lg font-semibold tracking-tight">Step 2 - Employees</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-4">
            <Field label="Name"><input name="name" className={inputClass} required /></Field>
            <Field label="Position"><input name="position" className={inputClass} required /></Field>
            <Field label="Monthly salary"><input name="monthlySalary" type="number" className={inputClass} required /></Field>
            <label className="mt-8 flex items-center gap-2 text-sm"><input name="isActive" type="checkbox" defaultChecked /> Active</label>
          </div>
          <button className={`mt-4 ${buttonPrimaryClass}`}>
            <Plus size={16} />
            Add employee
          </button>
        </form>

        <form onSubmit={addExpense} className={cardClass}>
          <h3 className="text-lg font-semibold tracking-tight">Step 3 - Recurring Expenses</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <Field label="Expense name"><input name="name" className={inputClass} required /></Field>
            <Field label="Category"><select name="category" className={inputClass}>{categories.map((item) => <option key={item}>{item}</option>)}</select></Field>
            <Field label="Monthly amount"><input name="amount" type="number" className={inputClass} required /></Field>
          </div>
          <button className={`mt-4 ${buttonPrimaryClass}`}>
            <Plus size={16} />
            Add recurring expense
          </button>
        </form>

        <form onSubmit={addProject} className={cardClass}>
          <h3 className="text-lg font-semibold tracking-tight">Step 4 - Active Projects</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <Field label="Project name"><input name="name" className={inputClass} required /></Field>
            <Field label="Client name"><input name="clientName" className={inputClass} required /></Field>
            <Field label="Total fee"><input name="totalFee" type="number" className={inputClass} required /></Field>
            <Field label="Status"><select name="status" className={inputClass}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></Field>
            <Field label="Start date"><input name="startDate" type="date" className={inputClass} /></Field>
            <Field label="Expected completion"><input name="expectedEndDate" type="date" className={inputClass} /></Field>
            <Field label="Estimated cost to complete"><input name="estimatedRemainingCost" type="number" className={inputClass} required /></Field>
          </div>
          <div className="mt-5 rounded-lg border border-neutral-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="font-medium">Assigned Team</h4>
              <button type="button" onClick={addProjectTeamMember} className={buttonSecondaryClass}>
                <Plus size={14} />
                Add another team member
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {projectTeam.map((assignment, index) => {
                const selectedByOtherRows = projectTeam
                  .filter((_, otherIndex) => otherIndex !== index)
                  .map((item) => item.employee);

                return (
                  <div key={index} className="grid gap-3 md:grid-cols-[1fr_160px_auto]">
                    <select
                      value={assignment.employee}
                      onChange={(event) => updateProjectTeam(index, { employee: event.target.value })}
                      className={inputClass}
                    >
                      <option value="">Select employee</option>
                      {employees.map((employee) => (
                        <option
                          key={employee._id}
                          value={employee._id}
                          disabled={selectedByOtherRows.includes(employee._id)}
                        >
                          {employee.name}
                        </option>
                      ))}
                    </select>
                    <input
                      value={assignment.allocationPercentage}
                      onChange={(event) => updateProjectTeam(index, { allocationPercentage: event.target.value })}
                      type="number"
                      min="0"
                      max="100"
                      className={inputClass}
                      placeholder="Allocation %"
                    />
                    <button type="button" onClick={() => removeProjectTeamMember(index)} className={buttonSecondaryClass}>
                      <Trash2 size={14} />
                      Remove
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
          <button className={`mt-4 ${buttonPrimaryClass}`}>
            <Plus size={16} />
            Add project
          </button>
        </form>

        <form onSubmit={addPayment} className={cardClass}>
          <h3 className="text-lg font-semibold tracking-tight">Step 5 - Existing Payments and Future Milestones</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <Field label="Project"><select name="project" className={inputClass} required>{projects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}</select></Field>
            <Field label="Milestone name"><input name="name" className={inputClass} required /></Field>
            <Field label="Amount"><input name="amount" type="number" className={inputClass} required /></Field>
            <Field label="Due date"><input name="dueDate" type="date" className={inputClass} required /></Field>
            <Field label="Status"><select name="status" className={inputClass}>{paymentStatuses.map((item) => <option key={item}>{item}</option>)}</select></Field>
            <Field label="Received date"><input name="receivedDate" type="date" className={inputClass} /></Field>
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm text-neutral-700">
            <input name="receivedBeforeOpeningBalanceDate" type="checkbox" />
            Received before opening balance date
          </label>
          <button className={`mt-4 ${buttonPrimaryClass}`}>
            <Plus size={16} />
            Add payment
          </button>
        </form>

        <section className={cardClass}>
          <h3 className="text-lg font-semibold tracking-tight">Final Review</h3>
          <button onClick={loadReview} className={`mt-4 ${buttonSecondaryClass}`}>
            <RefreshCw size={14} />
            Refresh review
          </button>
          {review ? (
            <dl className="mt-5 grid gap-4 text-sm md:grid-cols-2 xl:grid-cols-3">
              <div>Opening cash: <strong className="tabular-nums">{formatCurrency(review.openingCashBalanceCents)}</strong></div>
              <div>Payroll: <strong className="tabular-nums">{formatCurrency(review.payrollCents)}</strong></div>
              <div>Recurring overhead: <strong className="tabular-nums">{formatCurrency(review.recurringOverheadCents)}</strong></div>
              <div>Monthly overhead: <strong className="tabular-nums">{formatCurrency(review.monthlyOverheadCents)}</strong></div>
              <div>Active projects: <strong className="tabular-nums">{review.activeProjects}</strong></div>
              <div>Collected payments: <strong className="tabular-nums">{formatCurrency(review.collectedPaymentsCents)}</strong></div>
              <div>Expected payments: <strong className="tabular-nums">{formatCurrency(review.expectedPaymentsCents)}</strong></div>
              <div>Overdue payments: <strong className="tabular-nums">{formatCurrency(review.overduePaymentsCents)}</strong></div>
              <div>Operating reserve: <strong className="tabular-nums">{formatCurrency(review.operatingReserveCents)}</strong></div>
              <div>Committed project costs: <strong className="tabular-nums">{formatCurrency(review.committedProjectCostsCents)}</strong></div>
            </dl>
          ) : null}
          <button onClick={startReal} className={`mt-6 ${buttonPrimaryClass}`}>
            <Rocket size={16} />
            Start Using Real Data
          </button>
        </section>
      </div>
    </AppShell>
  );
}
