import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getServerToken } from "@/lib/auth-server";
import { isStaffRole } from "@/lib/auth";
import type { Booking, BookingStatus } from "@/lib/types";
import StatusBadge from "@/components/StatusBadge";
import StaffNav from "@/components/staff/StaffNav";
import StatusActions from "@/components/staff/StatusActions";
import { fmt } from "@/components/dashboard/BookingList";

export const metadata: Metadata = { title: "Loan requests", robots: { index: false, follow: false } };

// SSR (dynamic, not cached): staff data is private and per-request, and the role is verified here.
export const dynamic = "force-dynamic";

const FILTERS: { id: BookingStatus | "all"; label: string }[] = [
  { id: "pending", label: "Awaiting staff" },
  { id: "confirmed", label: "Out on loan" },
  { id: "completed", label: "Returned" },
  { id: "cancelled", label: "Cancelled" },
  { id: "all", label: "All" },
];

export default async function StaffPage({ searchParams }: PageProps<"/staff">) {
  // Defence in depth: the proxy already guards /staff, but the server checks the role again.
  const token = await getServerToken();
  if (!token) redirect("/login?callbackUrl=/staff");
  if (!isStaffRole(token.role)) redirect("/forbidden");

  const sp = await searchParams;
  const filter = (FILTERS.find((f) => f.id === sp.status)?.id ?? "pending") as BookingStatus | "all";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";

  const res = await fetch(`${process.env.API_BASE_URL}/bookings`, {
    cache: "no-store",
    headers: { Authorization: `Bearer ${token.accessToken}` },
  });
  if (!res.ok) throw new Error(`Booking API responded ${res.status}`);
  const { data: loans } = (await res.json()) as { data: Booking[] };

  const count = (id: string) => (id === "all" ? loans.length : loans.filter((l) => l.status === id).length);
  const shown = loans
    .filter((l) => filter === "all" || l.status === filter)
    .filter((l) => !q || [l.studentName, l.studentRegNo, l.equipmentName].some((v) => v?.toLowerCase().includes(q)));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Loan requests</h1>
        <p className="mt-2 text-muted">
          {count("pending")} waiting for a decision and {count("confirmed")} out on loan.
        </p>
      </div>
      <StaffNav current="loans" />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <Link
              key={f.id}
              href={`/staff?status=${f.id}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              aria-current={filter === f.id ? "true" : undefined}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${filter === f.id ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-ink"}`}
            >
              {f.label} <span className="font-mono">{count(f.id)}</span>
            </Link>
          ))}
        </nav>
        <form action="/staff" role="search" className="flex gap-2">
          <input type="hidden" name="status" value={filter} />
          <label htmlFor="staff-q" className="sr-only">Search loans</label>
          <input id="staff-q" name="q" type="search" defaultValue={q} placeholder="Student, reg no or equipment" className="w-64 rounded border border-line bg-surface px-3 py-2 text-sm" />
          <button className="rounded border border-ink px-3 py-2 text-sm font-medium">Search</button>
        </form>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-lg border border-dashed border-ink/25 bg-surface p-8 text-center text-muted">
          No loans in this list{q && <> for &ldquo;{q}&rdquo;</>}.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line bg-surface">
          <table className="w-full min-w-[760px] text-left text-sm">
            <caption className="sr-only">Loans, filtered by {filter}</caption>
            <thead className="border-b border-line bg-canvas/60 text-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Loan</th>
                <th scope="col" className="px-4 py-3 font-medium">Student</th>
                <th scope="col" className="px-4 py-3 font-medium">Equipment</th>
                <th scope="col" className="px-4 py-3 font-medium">Dates</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((l) => (
                <tr key={l.id} className="align-top">
                  <td className="px-4 py-4 font-mono text-muted">#{l.id}</td>
                  <td className="px-4 py-4">
                    <span className="block font-medium">{l.studentName}</span>
                    <span className="block font-mono text-xs text-muted">{l.studentRegNo ?? "No reg no"}</span>
                  </td>
                  <td className="px-4 py-4">
                    <Link href={`/resources/${l.equipmentId}`} className="font-medium hover:underline">{l.equipmentName}</Link>
                    <span className="ml-1 font-mono text-muted">× {l.quantity}</span>
                    {l.purpose && <span className="mt-0.5 block text-xs text-muted">{l.purpose}</span>}
                  </td>
                  <td className="px-4 py-4 text-muted">
                    <span className="block">Requested {fmt(l.createdAt)}</span>
                    {l.dueDate && <span className="block">Return by {fmt(l.dueDate)}</span>}
                  </td>
                  <td className="px-4 py-4"><StatusBadge status={l.status} /></td>
                  <td className="px-4 py-4"><StatusActions id={l.id} status={l.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
