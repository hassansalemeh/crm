"use client";

import { CheckCircle2 } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/DataState";
import { PageHeader } from "@/components/PageHeader";
import { dollarsToCents, formatCurrency } from "@/lib/currency";
import { buttonPrimaryClass, cardClass, inputClass } from "@/lib/ui";
import { settingsService } from "@/services/settingsService";
import type { CompanySettings } from "@/types/api";

export default function SettingsPage() {
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [cash, setCash] = useState("");
  const [reserveMonths, setReserveMonths] = useState("3");
  const [ownerCount, setOwnerCount] = useState("2");
  const [standardMonthlyWorkingHours, setStandardMonthlyWorkingHours] = useState("160");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    settingsService
      .get()
      .then((data) => {
        setSettings(data);
        setCash(String(data.openingCashBalanceCents / 100));
        setReserveMonths(String(data.reserveMonths));
        setOwnerCount(String(data.ownerCount));
        setStandardMonthlyWorkingHours(String(data.standardMonthlyWorkingHours));
      })
      .catch((err) => setError(err.message));
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaved(false);
    const updated = await settingsService.update({
      openingCashBalanceCents: dollarsToCents(cash),
      reserveMonths: Number(reserveMonths),
      ownerCount: Number(ownerCount),
      standardMonthlyWorkingHours: Number(standardMonthlyWorkingHours),
    });
    setSettings(updated);
    setSaved(true);
  };

  return (
    <AppShell>
      <PageHeader eyebrow="Company assumptions" title="Settings" />
      {error ? <ErrorState message={error} /> : null}
      {!settings && !error ? <LoadingState /> : null}
      {settings ? (
        <div className="grid gap-6 xl:grid-cols-[0.8fr_1fr]">
          <form onSubmit={submit} className={cardClass}>
            <h3 className="text-lg font-semibold tracking-tight">Financial Settings</h3>
            <div className="mt-5 space-y-4">
              <label className="block text-sm font-medium text-neutral-700">
                Opening cash balance
                <input value={cash} onChange={(event) => setCash(event.target.value)} type="number" className={`mt-2 ${inputClass}`} />
              </label>
              <label className="block text-sm font-medium text-neutral-700">
                Reserve months
                <input
                  value={reserveMonths}
                  onChange={(event) => setReserveMonths(event.target.value)}
                  type="number"
                  className={`mt-2 ${inputClass}`}
                />
              </label>
              <label className="block text-sm font-medium text-neutral-700">
                Owner count
                <input
                  value={ownerCount}
                  onChange={(event) => setOwnerCount(event.target.value)}
                  type="number"
                  className={`mt-2 ${inputClass}`}
                />
              </label>
              <label className="block text-sm font-medium text-neutral-700">
                Standard monthly working hours
                <input
                  value={standardMonthlyWorkingHours}
                  onChange={(event) => setStandardMonthlyWorkingHours(event.target.value)}
                  type="number"
                  className={`mt-2 ${inputClass}`}
                />
                <span className="mt-1 block text-xs font-normal text-neutral-500">Used to convert salaries into an hourly labor cost.</span>
              </label>
            </div>
            <button className={`mt-6 ${buttonPrimaryClass}`}>Save settings</button>
            {saved ? (
              <p className="mt-3 flex items-center gap-1.5 text-sm text-neutral-700">
                <CheckCircle2 size={14} />
                Settings saved.
              </p>
            ) : null}
          </form>
          <section className={cardClass}>
            <h3 className="text-lg font-semibold tracking-tight">Current Assumptions</h3>
            <dl className="mt-5 space-y-4 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-500">Opening cash balance</dt>
                <dd className="font-medium tabular-nums">{formatCurrency(settings.openingCashBalanceCents)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-500">Reserve months</dt>
                <dd className="font-medium tabular-nums">{settings.reserveMonths}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-500">Owners</dt>
                <dd className="font-medium tabular-nums">{settings.ownerCount}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-500">Standard monthly working hours</dt>
                <dd className="font-medium tabular-nums">{settings.standardMonthlyWorkingHours}</dd>
              </div>
            </dl>
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}
