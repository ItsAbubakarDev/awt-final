import type { Booking, BookingStatus } from "@/lib/types";

const statusStyle: Record<BookingStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-sky-100 text-sky-800",
  completed: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-ink/10 text-ink/60",
};

export default function BookingList({ bookings }: { bookings: Booking[] }) {
  if (bookings.length === 0) {
    return <p className="rounded-xl border border-dashed border-ink/20 p-8 text-center text-ink/60">No loans yet. Request one with the form.</p>;
  }
  return (
    <ul className="divide-y divide-ink/10 rounded-xl border border-ink/10 bg-white" aria-label="My loans">
      {bookings.map((b) => (
        <li key={b.id} className={`flex items-center justify-between gap-4 px-5 py-4 ${b.optimistic ? "opacity-60" : ""}`}>
          <div>
            <p className="font-medium">
              {b.equipmentName} <span className="text-ink/50">× {b.quantity}</span>
            </p>
            <p className="text-sm text-ink/60">
              {b.purpose || "No purpose given"}
              {b.optimistic ? " · saving…" : ` · #${b.id}`}
            </p>
          </div>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyle[b.status]}`}>{b.status}</span>
        </li>
      ))}
    </ul>
  );
}
