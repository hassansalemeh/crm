import { ChevronDown, ChevronUp, Plus, Trash2, Wand2 } from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import { buttonSecondaryClass, cardClass, inputClass } from "@/lib/ui";
import type { DocumentLineItem, PaymentMilestoneInput } from "@/types/api";

const swap = <T,>(list: T[], a: number, b: number) => {
  const next = [...list];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
};

const iconButtonClass =
  "inline-flex items-center justify-center rounded-md border border-neutral-300 p-2 text-neutral-600 transition hover:border-neutral-950 hover:text-neutral-950 disabled:opacity-30";

const lineItemAmountCents = (item: DocumentLineItem) => Math.round(item.quantity * item.unitPriceCents);

/**
 * A payment schedule is intentionally its own list, not one row per line item — a service can be
 * split into several installments, and one payment can cover several services. "Prefill" just gives
 * a fast starting point (one milestone per line item); the owner is free to add, remove, merge, or
 * split rows afterward.
 */
export function PaymentScheduleEditor({
  milestones,
  onChange,
  lineItems,
  totalCents,
}: {
  milestones: PaymentMilestoneInput[];
  onChange: (milestones: PaymentMilestoneInput[]) => void;
  lineItems: DocumentLineItem[];
  totalCents: number;
}) {
  const update = (index: number, patch: Partial<PaymentMilestoneInput>) =>
    onChange(milestones.map((milestone, i) => (i === index ? { ...milestone, ...patch } : milestone)));
  const remove = (index: number) => onChange(milestones.filter((_, i) => i !== index));
  const add = () => onChange([...milestones, { name: "", amountCents: 0, dueDate: "" }]);
  const moveUp = (index: number) => index > 0 && onChange(swap(milestones, index, index - 1));
  const moveDown = (index: number) => index < milestones.length - 1 && onChange(swap(milestones, index, index + 1));

  const prefillFromLineItems = () =>
    onChange(
      lineItems
        .filter((item) => item.title.trim())
        .map((item) => ({ name: item.title, amountCents: lineItemAmountCents(item), dueDate: "" })),
    );

  const scheduledCents = milestones.reduce((sum, milestone) => sum + milestone.amountCents, 0);
  const matchesTotal = scheduledCents === totalCents;

  return (
    <div className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold tracking-tight">Payment Schedule</h3>
          <p className="mt-1 text-sm text-neutral-500">
            When this estimate is accepted, these become the payment milestones on the Payments page — nothing to re-enter.
          </p>
        </div>
        {lineItems.some((item) => item.title.trim()) ? (
          <button type="button" onClick={prefillFromLineItems} className={buttonSecondaryClass}>
            <Wand2 size={14} />
            Prefill from line items
          </button>
        ) : null}
      </div>

      <div className="mt-4 space-y-2">
        {milestones.length === 0 ? (
          <p className="text-sm text-neutral-500">No payment milestones yet. The owner can still add these later on the Invoice page after conversion.</p>
        ) : (
          milestones.map((milestone, index) => (
            <div key={index} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-7">
              <input
                value={milestone.name}
                onChange={(event) => update(index, { name: event.target.value })}
                placeholder="Payment name (e.g. Deposit)"
                className={`lg:col-span-3 ${inputClass}`}
                required
              />
              <input
                value={milestone.amountCents / 100}
                onChange={(event) => update(index, { amountCents: Math.round(Number(event.target.value || 0) * 100) })}
                type="number"
                step="0.01"
                min="0"
                placeholder="Amount"
                className={inputClass}
                required
              />
              <input
                value={milestone.dueDate}
                onChange={(event) => update(index, { dueDate: event.target.value })}
                type="date"
                className={inputClass}
                required
              />
              <div className="flex gap-1 lg:col-span-2">
                <button type="button" onClick={() => moveUp(index)} disabled={index === 0} title="Move up" className={iconButtonClass}>
                  <ChevronUp size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => moveDown(index)}
                  disabled={index === milestones.length - 1}
                  title="Move down"
                  className={iconButtonClass}
                >
                  <ChevronDown size={14} />
                </button>
                <button type="button" onClick={() => remove(index)} className={`flex-1 ${buttonSecondaryClass}`}>
                  <Trash2 size={14} />
                  Remove
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={add} className={buttonSecondaryClass}>
          <Plus size={14} />
          Add payment
        </button>
        {milestones.length > 0 ? (
          <p className={`text-sm ${matchesTotal ? "text-neutral-500" : "text-neutral-950 font-medium"}`}>
            Scheduled: {formatCurrency(scheduledCents)} of {formatCurrency(totalCents)}
            {!matchesTotal ? " — doesn't match the total yet" : ""}
          </p>
        ) : null}
      </div>
    </div>
  );
}
