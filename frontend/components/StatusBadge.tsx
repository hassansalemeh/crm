import { AlertTriangle, CheckCircle2, Circle, CircleDollarSign, Clock, PauseCircle, RefreshCw, XCircle, type LucideIcon } from "lucide-react";

const tiers = {
  solid: "border-neutral-950 bg-neutral-950 text-white",
  alert: "border-neutral-950 bg-white text-neutral-950",
  soft: "border-neutral-300 bg-white text-neutral-600",
  muted: "border-neutral-200 bg-neutral-100 text-neutral-400",
} as const;

const statusMap: Record<string, { tier: keyof typeof tiers; icon: LucideIcon }> = {
  HEALTHY: { tier: "solid", icon: CheckCircle2 },
  IN_PROGRESS: { tier: "solid", icon: CheckCircle2 },
  RECEIVED: { tier: "solid", icon: CheckCircle2 },
  AT_RISK: { tier: "alert", icon: AlertTriangle },
  WAITING_PAYMENT: { tier: "alert", icon: Clock },
  OVERDUE: { tier: "alert", icon: AlertTriangle },
  ON_HOLD: { tier: "alert", icon: PauseCircle },
  PLANNED: { tier: "soft", icon: Circle },
  TODO: { tier: "soft", icon: Circle },
  EXPECTED: { tier: "soft", icon: Clock },
  COMPLETED: { tier: "muted", icon: CheckCircle2 },
  CANCELLED: { tier: "muted", icon: XCircle },
  DRAFT: { tier: "muted", icon: Circle },
  SENT: { tier: "soft", icon: Clock },
  NEGOTIATING: { tier: "alert", icon: RefreshCw },
  ACCEPTED: { tier: "solid", icon: CheckCircle2 },
  REJECTED: { tier: "muted", icon: XCircle },
  EXPIRED: { tier: "muted", icon: Clock },
  PAID: { tier: "solid", icon: CheckCircle2 },
  PARTIALLY_PAID: { tier: "alert", icon: CircleDollarSign },
};

export function StatusBadge({ status }: { status: string }) {
  const entry = statusMap[status] ?? statusMap.COMPLETED;
  const Icon = entry.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${tiers[entry.tier]}`}
    >
      <Icon size={12} strokeWidth={2.25} />
      {status.replaceAll("_", " ")}
    </span>
  );
}
