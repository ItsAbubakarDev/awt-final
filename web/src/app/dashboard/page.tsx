import { Suspense } from "react";
import type { Metadata } from "next";
import Dashboard from "@/components/dashboard/Dashboard";

export const metadata: Metadata = { title: "My loans" };

// Client Component (CSR): this server page is only a static shell. The user's loans are private,
// change after every action and need an optimistic UI, so they are fetched in the browser with
// TanStack Query (through our /api/bookings Route Handler). The proxy redirects anonymous users to /login.
export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">My loans</h1>
        <p className="text-ink/60">Request equipment and follow the status of your loans.</p>
      </div>
      <Suspense fallback={<p className="text-ink/60">Loading…</p>}>
        <Dashboard />
      </Suspense>
    </div>
  );
}
