import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import { buttonSecondaryClass, cardClass, inputClass } from "@/lib/ui";
import type { DocumentLineItem } from "@/types/api";

const swap = <T,>(list: T[], a: number, b: number) => {
  const next = [...list];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
};

const iconButtonClass =
  "inline-flex items-center justify-center rounded-md border border-neutral-300 p-2 text-neutral-600 transition hover:border-neutral-950 hover:text-neutral-950 disabled:opacity-30";

export function LineItemsEditor({
  items,
  onChange,
}: {
  items: DocumentLineItem[];
  onChange: (items: DocumentLineItem[]) => void;
}) {
  const update = (index: number, patch: Partial<DocumentLineItem>) =>
    onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  const remove = (index: number) => onChange(items.filter((_, i) => i !== index));
  const add = () => onChange([...items, { title: "", quantity: 1, unitPriceCents: 0 }]);
  const moveUp = (index: number) => index > 0 && onChange(swap(items, index, index - 1));
  const moveDown = (index: number) => index < items.length - 1 && onChange(swap(items, index, index + 1));

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={index} className={cardClass}>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-7">
            <input
              value={item.code ?? ""}
              onChange={(event) => update(index, { code: event.target.value })}
              placeholder="Code (e.g. CD)"
              className={inputClass}
            />
            <input
              value={item.title}
              onChange={(event) => update(index, { title: event.target.value })}
              placeholder="Service title"
              className={`lg:col-span-2 ${inputClass}`}
              required
            />
            <input
              value={item.quantity}
              onChange={(event) => update(index, { quantity: Number(event.target.value || 0) })}
              type="number"
              step="0.5"
              min="0"
              placeholder="Quantity"
              className={inputClass}
              required
            />
            <input
              value={item.unitPriceCents / 100}
              onChange={(event) => update(index, { unitPriceCents: Math.round(Number(event.target.value || 0) * 100) })}
              type="number"
              step="0.01"
              min="0"
              placeholder="Unit price"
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
                disabled={index === items.length - 1}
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
          <textarea
            value={item.description ?? ""}
            onChange={(event) => update(index, { description: event.target.value })}
            placeholder="Description / scope of work"
            rows={3}
            className={`mt-2 w-full ${inputClass}`}
          />
          <p className="mt-1 text-right text-sm text-neutral-500">
            Amount: <span className="font-medium text-neutral-950">{formatCurrency(Math.round(item.quantity * item.unitPriceCents))}</span>
          </p>
        </div>
      ))}
      <button type="button" onClick={add} className={buttonSecondaryClass}>
        <Plus size={14} />
        Add line item
      </button>
    </div>
  );
}
