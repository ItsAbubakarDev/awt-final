import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import type { Booking } from "@/lib/types";

/**
 * API dates are SQLite UTC timestamps ("2026-12-30 21:50:55") or plain dates ("2027-01-15").
 * Timestamps are shown in Pakistan time on both server and browser, so SSR and CSR agree.
 */
export function fmt(d?: string | null) {
  if (!d) return null;
  const opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" };
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
  const iso = d.includes("T") ? d : `${d.replace(" ", "T")}Z`;
  return new Date(iso).toLocaleDateString("en-GB", { ...opts, timeZone: "Asia/Karachi" });
}

interface Props {
  bookings: Booking[];
  onCancel?: (b: Booking) => void;
  cancellingId?: number | null;
  emptyText?: string;
}

export default function BookingList({ bookings, onCancel, cancellingId, emptyText = "No loans yet. Request one with the form." }: Props) {
  if (bookings.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-ink/25 bg-surface p-8 text-center">
        <p className="text-muted">{emptyText}</p>
        <Link href="/resources" className="mt-3 inline-block font-medium text-link hover:underline">Browse the catalogue</Link>
      </div>
    );
  }
  return (
    <ul className="divide-y divide-line rounded-lg border border-line bg-surface" aria-label="My loans">
      {bookings.map((b) => {
        const canCancel = !b.optimistic && (b.status === "pending" || b.status === "confirmed") && onCancel;
        return (
          <li key={b.id} className={`flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${b.optimistic ? "opacity-60" : ""}`}>
            <div className="min-w-0">
              <p className="font-medium">
                <Link href={`/resources/${b.equipmentId}`} className="hover:underline">{b.equipmentName}</Link>{" "}
                <span className="font-mono text-sm text-muted">× {b.quantity}</span>
              </p>
              <p className="mt-0.5 text-sm text-muted">
                {b.purpose || "No purpose given"}
              </p>
              <p className="mt-1 text-xs text-muted">
                {b.optimistic ? "Sending request…" : <>Loan <span className="font-mono">#{b.id}</span>, requested {fmt(b.createdAt)}</>}
                {b.dueDate && <>, return by {fmt(b.dueDate)}</>}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <StatusBadge status={b.status} />
              {canCancel && (
                <button
                  onClick={() => onCancel(b)}
                  disabled={cancellingId === b.id}
                  className="rounded border border-line px-3 py-1.5 text-sm font-medium hover:border-danger hover:text-danger disabled:opacity-50"
                  aria-label={`Cancel loan ${b.id} for ${b.equipmentName}`}
                >
                  Cancel
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
