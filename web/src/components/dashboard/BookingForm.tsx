"use client";

import { useState } from "react";
import type { NewBooking, Resource } from "@/lib/types";

export interface ApiProblem {
  status: number;
  message: string;
}

interface Props {
  resources: Pick<Resource, "id" | "name" | "availableQuantity">[];
  onSubmit: (values: NewBooking) => void;
  pending?: boolean;
  apiError?: ApiProblem | null;
  defaultEquipmentId?: string;
}

/** Presentational form: validates on the client, then hands valid values to the parent's mutation. */
export default function BookingForm({ resources, onSubmit, pending, apiError, defaultEquipmentId = "" }: Props) {
  const [equipmentId, setEquipmentId] = useState(defaultEquipmentId);
  const [quantity, setQuantity] = useState("1");
  const [purpose, setPurpose] = useState("");
  const [errors, setErrors] = useState<{ equipmentId?: string; quantity?: string }>({});

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!equipmentId) next.equipmentId = "Please choose the equipment you want to borrow.";
    const qty = Number(quantity);
    if (!quantity.trim() || !Number.isInteger(qty) || qty < 1) next.quantity = "Quantity must be a whole number of at least 1.";
    setErrors(next);
    if (Object.keys(next).length) return;
    onSubmit({ equipmentId: Number(equipmentId), quantity: qty, purpose: purpose.trim() });
  }

  const field = "w-full rounded-md border bg-white px-3 py-2 text-sm outline-none focus:border-accent";

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-xl border border-ink/10 bg-white p-5" aria-label="New loan">
      <h2 className="font-semibold">Request a loan</h2>

      <div className="space-y-1">
        <label htmlFor="equipment" className="text-sm font-medium">Equipment</label>
        <select
          id="equipment"
          value={equipmentId}
          onChange={(e) => setEquipmentId(e.target.value)}
          aria-invalid={!!errors.equipmentId}
          className={`${field} ${errors.equipmentId ? "border-red-500" : "border-ink/20"}`}
        >
          <option value="">Choose equipment…</option>
          {resources.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} ({r.availableQuantity} available)
            </option>
          ))}
        </select>
        {errors.equipmentId && <p className="text-sm text-red-600">{errors.equipmentId}</p>}
      </div>

      <div className="space-y-1">
        <label htmlFor="quantity" className="text-sm font-medium">Quantity</label>
        <input
          id="quantity"
          type="number"
          min={1}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          aria-invalid={!!errors.quantity}
          className={`${field} ${errors.quantity ? "border-red-500" : "border-ink/20"}`}
        />
        {errors.quantity && <p className="text-sm text-red-600">{errors.quantity}</p>}
      </div>

      <div className="space-y-1">
        <label htmlFor="purpose" className="text-sm font-medium">Purpose <span className="font-normal text-ink/50">(optional)</span></label>
        <input id="purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)} maxLength={300} placeholder="e.g. FYP demo" className={`${field} border-ink/20`} />
      </div>

      {apiError && (
        <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          <p className="font-semibold">
            {apiError.status === 409 ? "Not enough units left" : `Request failed (${apiError.status})`}
          </p>
          <p>{apiError.message}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-accent px-4 py-2 font-medium text-white hover:bg-accent/90 disabled:opacity-60"
      >
        {pending ? "Requesting…" : "Request loan"}
      </button>
    </form>
  );
}
