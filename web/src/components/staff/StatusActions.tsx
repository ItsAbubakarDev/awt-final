"use client";

import { useActionState } from "react";
import { updateStatus, type ActionState } from "@/app/staff/actions";
import type { BookingStatus } from "@/lib/types";

const NEXT: Record<BookingStatus, { status: BookingStatus; label: string }[]> = {
  pending: [{ status: "confirmed", label: "Confirm" }, { status: "cancelled", label: "Reject" }],
  confirmed: [{ status: "completed", label: "Mark returned" }, { status: "cancelled", label: "Cancel" }],
  completed: [],
  cancelled: [],
};

/** Forward-only status buttons. The Server Action's result (including API errors) is shown under the buttons. */
export default function StatusActions({ id, status }: { id: number; status: BookingStatus }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateStatus, null);
  if (NEXT[status].length === 0) return <span className="text-sm text-muted">Closed</span>;
  return (
    <form action={action} className="space-y-1.5">
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-wrap gap-2">
        {NEXT[status].map((n) => (
          <button
            key={n.status}
            name="status"
            value={n.status}
            disabled={pending}
            className={`rounded px-3 py-1.5 text-sm font-medium disabled:opacity-50 ${
              n.status === "cancelled" ? "border border-line hover:border-danger hover:text-danger" : "bg-ink text-white hover:bg-ink/85"
            }`}
          >
            {n.label}
          </button>
        ))}
      </div>
      {state && !state.ok && <p role="alert" className="text-sm text-danger">{state.message}</p>}
    </form>
  );
}
