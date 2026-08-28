"use client";

import { Plus } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/DataState";
import { PageHeader } from "@/components/PageHeader";
import { Pill } from "@/components/Pill";
import { dollarsToCents, formatCurrency, formatDate } from "@/lib/currency";
import { buttonPrimaryClass, cardClass, inputClass, tableHeadClass, tableWrapClass } from "@/lib/ui";
import { expenseService } from "@/services/expenseService";
import type { Expense } from "@/types/api";

const categories = ["RENT", "ELECTRICITY", "INTERNET", "SOFTWARE", "TRANSPORTATION", "ACCOUNTING", "OFFICE", "OTHER"];

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("RENT");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<"RECURRING" | "ONE_TIME">("RECURRING");

  const load = () =>
    expenseService
      .list()
      .then(setExpenses)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await expenseService.create({
      name,
      category,
      amountCents: dollarsToCents(amount),
      type,
      date: new Date().toISOString(),
      isRecurring: type === "RECURRING",
    });
    setName("");
    setAmount("");
    await load();
  };

  return (
    <AppShell>
      <PageHeader eyebrow="Operating costs" title="Expenses" description="Recurring and one-time costs that make up monthly overhead." />
      {error ? <ErrorState message={error} /> : null}
      <form onSubmit={submit} className={`mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 ${cardClass}`}>
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Expense name" className={inputClass} required />
        <select value={category} onChange={(event) => setCategory(event.target.value)} className={inputClass}>
          {categories.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <input
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          placeholder="Amount"
          type="number"
          className={inputClass}
          required
        />
        <select value={type} onChange={(event) => setType(event.target.value as "RECURRING" | "ONE_TIME")} className={inputClass}>
          <option>RECURRING</option>
          <option>ONE_TIME</option>
        </select>
        <button className={buttonPrimaryClass}>
          <Plus size={16} />
          Add expense
        </button>
      </form>
      {loading ? <LoadingState /> : null}
      {!loading ? (
        <div className={tableWrapClass}>
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {expenses.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-neutral-500" colSpan={6}>
                    No expenses yet.
                  </td>
                </tr>
              ) : (
                expenses.map((expense) => (
                  <tr key={expense._id} className="transition hover:bg-neutral-50">
                    <td className="px-4 py-4 font-medium">{expense.name}</td>
                    <td className="px-4 py-4">{expense.category.replaceAll("_", " ")}</td>
                    <td className="px-4 py-4 tabular-nums">{formatCurrency(expense.amountCents)}</td>
                    <td className="px-4 py-4">{expense.type.replaceAll("_", " ")}</td>
                    <td className="px-4 py-4">{formatDate(expense.date)}</td>
                    <td className="px-4 py-4">
                      <Pill active={expense.isActive} />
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
