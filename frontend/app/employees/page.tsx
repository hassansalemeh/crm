"use client";

import { KeyRound, UserPlus } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/DataState";
import { PageHeader } from "@/components/PageHeader";
import { Pill } from "@/components/Pill";
import { dollarsToCents, formatCurrency } from "@/lib/currency";
import { buttonPrimaryClass, buttonSecondaryClass, cardClass, inputClass, tableHeadClass, tableWrapClass } from "@/lib/ui";
import { employeeService } from "@/services/employeeService";
import type { Employee } from "@/types/api";

function EmployeeLoginCell({ employee, onChanged }: { employee: Employee; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState(employee.loginEmail ?? `${employee.name.toLowerCase().replace(/\s+/g, ".")}@nextudio.local`);
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedPassword, setSavedPassword] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (employee.hasLogin) {
        await employeeService.resetLoginPassword(employee._id, { temporaryPassword: password });
      } else {
        await employeeService.createLogin(employee._id, { email, temporaryPassword: password });
      }
      setSavedPassword(password);
      setPassword("");
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save login");
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <div className="flex items-center gap-2">
        {employee.hasLogin ? (
          <span className="text-neutral-500">{employee.loginEmail}</span>
        ) : (
          <span className="text-neutral-400">No login</span>
        )}
        <button onClick={() => setOpen(true)} className="text-neutral-950 underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-950">
          {employee.hasLogin ? "Reset password" : "Create login"}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
      {!employee.hasLogin ? (
        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          type="email"
          placeholder="Login email"
          className={`${inputClass} w-48`}
          required
        />
      ) : null}
      <input
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder="Temporary password"
        className={`${inputClass} w-40`}
        minLength={8}
        required
      />
      <button disabled={saving} className={buttonPrimaryClass}>
        <KeyRound size={14} />
        Save
      </button>
      <button type="button" onClick={() => setOpen(false)} className={buttonSecondaryClass}>
        Cancel
      </button>
      {error ? <p className="w-full text-sm text-neutral-950">{error}</p> : null}
      {savedPassword ? (
        <p className="w-full text-sm text-neutral-600">
          Share this temporary password with {employee.name}: <span className="font-medium text-neutral-950">{savedPassword}</span>
        </p>
      ) : null}
    </form>
  );
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [position, setPosition] = useState("");
  const [salary, setSalary] = useState("");

  const load = () =>
    employeeService
      .list()
      .then(setEmployees)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await employeeService.create({ name, position, monthlySalaryCents: dollarsToCents(salary) });
    setName("");
    setPosition("");
    setSalary("");
    await load();
  };

  return (
    <AppShell>
      <PageHeader eyebrow="Payroll baseline" title="Employees" description="The team and the monthly payroll that feeds overhead." />
      {error ? <ErrorState message={error} /> : null}
      <form onSubmit={submit} className={`mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 ${cardClass}`}>
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Name" className={inputClass} required />
        <input value={position} onChange={(event) => setPosition(event.target.value)} placeholder="Position" className={inputClass} required />
        <input
          value={salary}
          onChange={(event) => setSalary(event.target.value)}
          placeholder="Monthly salary"
          type="number"
          className={inputClass}
          required
        />
        <button className={buttonPrimaryClass}>
          <UserPlus size={16} />
          Add employee
        </button>
      </form>
      {loading ? <LoadingState /> : null}
      {!loading ? (
        <div className={tableWrapClass}>
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Position</th>
                <th className="px-4 py-3">Monthly Salary</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Login</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {employees.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-neutral-500" colSpan={5}>
                    No employees yet.
                  </td>
                </tr>
              ) : (
                employees.map((employee) => (
                  <tr key={employee._id} className="transition hover:bg-neutral-50">
                    <td className="px-4 py-4 font-medium">{employee.name}</td>
                    <td className="px-4 py-4">{employee.position}</td>
                    <td className="px-4 py-4 tabular-nums">{formatCurrency(employee.monthlySalaryCents)}</td>
                    <td className="px-4 py-4">
                      <Pill active={employee.isActive} />
                    </td>
                    <td className="px-4 py-4 text-sm">
                      <EmployeeLoginCell employee={employee} onChanged={load} />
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
