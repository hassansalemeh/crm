import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

const tones = {
  notice: "border-neutral-200 bg-neutral-50 text-neutral-700",
  warning: "border-neutral-950 bg-white text-neutral-950",
} as const;

export function Banner({
  tone = "notice",
  icon: Icon,
  children,
}: {
  tone?: keyof typeof tones;
  icon?: LucideIcon;
  children: ReactNode;
}) {
  return (
    <div className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${tones[tone]}`}>
      {Icon ? <Icon size={18} className="mt-0.5 shrink-0" /> : null}
      <div className="flex-1">{children}</div>
    </div>
  );
}
