import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getServerToken } from "@/lib/auth-server";
import { isStaffRole } from "@/lib/auth";
import type { Booking, BookingStatus } from "@/lib/types";
import { updateStatus } from "./actions";

export const metadata: Metadata = { title: "Staff" };

// SSR (dynamic, not cached): staff data is private and per-request, and the role is verified here.
export const dynamic = "force-dynamic";

const NEXT: Record<BookingStatus, BookingStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export default async function StaffPage() {
  // Defence in depth: the proxy already guards /staff, but the server checks the role again.
  const token = await getServerToken();
  if (!token) redirect("/login?callbackUrl=/staff");
  if (!isStaffRole(token.role)) redirect("/forbidden");

  const res = await fetch(`${process.env.API_BASE_URL}/bookings`, {
    cache: "no-store",
    headers: { Authorization: `Bearer ${token.accessToken}` },
  });
  if (!res.ok) throw new Error(`Booking API responded ${res.status}`);
  const { data: loans } = (await res.json()) as { data: Booking[] };

  const counts = loans.reduce<Record<string, number>>((acc, l) => ({ ...acc, [l.status]: (acc[l.status] ?? 0) + 1 }), {});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">All loans</h1>
        <p className="text-ink/60">
          {loans.length} total · {counts.pending ?? 0} pending · {counts.confirmed ?? 0} confirmed · {counts.completed ?? 0} completed
        </p>
      </div>
      <div className="overflow-x-auto rounded-xl border border-ink/10 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink/10 text-ink/60">
            <tr>
              <th className="px-4 py-3 font-medium">#</th>
              <th className="px-4 py-3 font-medium">Equipment</th>
              <th className="px-4 py-3 font-medium">Student</th>
              <th className="px-4 py-3 font-medium">Qty</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Move forward</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {loans.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3 font-mono text-ink/50">{l.id}</td>
                <td className="px-4 py-3">{l.equipmentName}</td>
                <td className="px-4 py-3">{l.studentName} <span className="text-ink/50">{l.studentRegNo}</span></td>
                <td className="px-4 py-3">{l.quantity}</td>
                <td className="px-4 py-3">{l.status}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    {NEXT[l.status].map((s) => (
                      <form key={s} action={updateStatus}>
                        <input type="hidden" name="id" value={l.id} />
                        <input type="hidden" name="status" value={s} />
                        <button className={`rounded-md px-2.5 py-1 text-xs font-medium ${s === "cancelled" ? "border border-red-300 text-red-700" : "bg-accent text-white"}`}>
                          {s === "confirmed" ? "Confirm" : s === "completed" ? "Complete" : "Cancel"}
                        </button>
                      </form>
                    ))}
                    {NEXT[l.status].length === 0 && <span className="text-ink/40">closed</span>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
