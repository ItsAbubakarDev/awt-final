"use client";

import { useMemo, useState } from "react";
import type { NewBooking, Resource } from "@/lib/types";

export interface ApiProblem {
  status: number;
  message: string;
}

interface Props {
  resources: Pick<Resource, "id" | "name" | "availableQuantity" | "category">[];
  onSubmit: (values: NewBooking) => void;
  pending?: boolean;
  apiError?: ApiProblem | null;
  defaultEquipmentId?: string;
}

const today = () => new Date().toISOString().slice(0, 10);

/** Presentational form: validates on the client, then hands valid values to the parent's mutation. */
export default function BookingForm({ resources, onSubmit, pending, apiError, defaultEquipmentId = "" }: Props) {
  const [equipmentId, setEquipmentId] = useState(defaultEquipmentId);
  const [quantity, setQuantity] = useState("1");
  const [dueDate, setDueDate] = useState("");
  const [purpose, setPurpose] = useState("");
  const [errors, setErrors] = useState<{ equipmentId?: string; quantity?: string; dueDate?: string }>({});

  const groups = useMemo(() => {
    const map = new Map<string, Props["resources"]>();
    for (const r of resources) map.set(r.category ?? "Other", [...(map.get(r.category ?? "Other") ?? []), r]);
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [resources]);
  const selected = resources.find((r) => String(r.id) === equipmentId);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!equipmentId) next.equipmentId = "Please choose the equipment you want to borrow.";
    const qty = Number(quantity);
    if (!quantity.trim() || !Number.isInteger(qty) || qty < 1) next.quantity = "Quantity must be a whole number of at least 1.";
    if (dueDate && dueDate < today()) next.dueDate = "The return date cannot be in the past.";
    setErrors(next);
    if (Object.keys(next).length) return;
    onSubmit({ equipmentId: Number(equipmentId), quantity: qty, purpose: purpose.trim(), ...(dueDate && { dueDate }) });
  }

  const field = "w-full rounded border bg-surface px-3.5 py-2.5";

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-lg border border-line bg-surface p-6" aria-label="New loan">
      <div>
        <h2 className="text-lg font-semibold">Request a loan</h2>
        <p className="mt-1 text-sm text-muted">Units are held for you as soon as you send the request.</p>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="equipment" className="block text-sm font-medium">Equipment</label>
        <select
          id="equipment"
          value={equipmentId}
          onChange={(e) => setEquipmentId(e.target.value)}
          aria-invalid={!!errors.equipmentId}
          aria-describedby={errors.equipmentId ? "equipment-error" : undefined}
          className={`${field} ${errors.equipmentId ? "border-danger" : "border-line"}`}
        >
          <option value="">Choose equipment…</option>
          {groups.map(([category, items]) => (
            <optgroup key={category} label={category}>
              {items.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.availableQuantity} available)
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        {errors.equipmentId && <p id="equipment-error" className="text-sm text-danger">{errors.equipmentId}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="quantity" className="block text-sm font-medium">Quantity</label>
          <input
            id="quantity"
            type="number"
            inputMode="numeric"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            aria-invalid={!!errors.quantity}
            aria-describedby={errors.quantity ? "quantity-error" : selected ? "quantity-hint" : undefined}
            className={`${field} ${errors.quantity ? "border-danger" : "border-line"}`}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="dueDate" className="block text-sm font-medium">Return by <span className="font-normal text-muted">(optional)</span></label>
          <input
            id="dueDate"
            type="date"
            min={today()}
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-invalid={!!errors.dueDate}
            className={`${field} ${errors.dueDate ? "border-danger" : "border-line"}`}
          />
        </div>
      </div>
      {errors.quantity && <p id="quantity-error" className="-mt-3 text-sm text-danger">{errors.quantity}</p>}
      {errors.dueDate && <p className="-mt-3 text-sm text-danger">{errors.dueDate}</p>}
      {selected && !errors.quantity && (
        <p id="quantity-hint" className="-mt-3 text-sm text-muted">{selected.availableQuantity} units on the shelf right now.</p>
      )}

      <div className="space-y-1.5">
        <label htmlFor="purpose" className="block text-sm font-medium">Purpose <span className="font-normal text-muted">(optional)</span></label>
        <input id="purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)} maxLength={300} placeholder="e.g. FYP demo, IoT lab assignment" className={`${field} border-line`} />
      </div>

      {apiError && (
        <div role="alert" className="rounded border border-danger/40 bg-danger-soft px-4 py-3 text-sm text-danger">
          <p className="font-semibold">
            {apiError.status === 409 ? "Not enough units left" : `Request failed (${apiError.status})`}
          </p>
          <p className="mt-0.5">{apiError.message}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded bg-ink px-4 py-3 font-medium text-white hover:bg-ink/85 disabled:opacity-60"
      >
        {pending ? "Requesting…" : "Request loan"}
      </button>
    </form>
  );
}
