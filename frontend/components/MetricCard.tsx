import type { LucideIcon } from "lucide-react";
import { formatCurrency } from "@/lib/currency";

export function MetricCard({
  label,
  valueCents,
  detail,
  emphasis = false,
  icon: Icon,
}: {
  label: string;
  valueCents?: number;
  detail?: string;
  emphasis?: boolean;
  icon?: LucideIcon;
}) {
  return (
    <section
      className={`rounded-xl border p-5 transition ${
        emphasis
          ? "border-neutral-950 bg-neutral-950 text-white shadow-[0_8px_24px_-12px_rgba(20,20,15,0.45)]"
          : "border-neutral-200 bg-white shadow-[0_1px_2px_rgba(20,20,15,0.04)] hover:border-neutral-300"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className={`text-xs uppercase tracking-[0.16em] ${emphasis ? "text-neutral-300" : "text-neutral-500"}`}>
          {label}
        </p>
        {Icon ? <Icon size={16} strokeWidth={2} className={emphasis ? "text-neutral-400" : "text-neutral-400"} /> : null}
      </div>
      <p className="mt-4 text-3xl font-semibold tracking-tight tabular-nums">
        {valueCents === undefined ? detail : formatCurrency(valueCents)}
      </p>
      {detail && valueCents !== undefined ? (
        <p className={`mt-2 text-sm ${emphasis ? "text-neutral-300" : "text-neutral-500"}`}>{detail}</p>
      ) : null}
    </section>
  );
}
