import { ChevronDown, ChevronsUp, Equal, Flame } from "lucide-react";
import type { TaskPriority } from "@/types/api";

const styles: Record<TaskPriority, { tier: string; icon: typeof Flame; label: string }> = {
  URGENT: { tier: "border-neutral-950 bg-neutral-950 text-white", icon: Flame, label: "Urgent" },
  HIGH: { tier: "border-2 border-neutral-950 bg-white text-neutral-950", icon: ChevronsUp, label: "High" },
  NORMAL: { tier: "border border-neutral-300 bg-white text-neutral-600", icon: Equal, label: "Normal" },
  LOW: { tier: "border border-neutral-200 bg-neutral-50 text-neutral-400", icon: ChevronDown, label: "Low" },
};

export function PriorityTag({ priority }: { priority: TaskPriority }) {
  const { tier, icon: Icon, label } = styles[priority] ?? styles.NORMAL;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${tier}`}>
      <Icon size={11} strokeWidth={2.5} />
      {label}
    </span>
  );
}
