export function Pill({
  active,
  trueLabel = "Active",
  falseLabel = "Inactive",
}: {
  active: boolean;
  trueLabel?: string;
  falseLabel?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
        active ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-200 bg-neutral-100 text-neutral-400"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-white" : "bg-neutral-400"}`} />
      {active ? trueLabel : falseLabel}
    </span>
  );
}
