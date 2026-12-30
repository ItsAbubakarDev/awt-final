import { Suspense } from "react";
import type { Metadata } from "next";
import Dashboard from "@/components/dashboard/Dashboard";
import Greeting from "@/components/dashboard/Greeting";

export const metadata: Metadata = { title: "My loans", robots: { index: false, follow: false } };

// Client Component (CSR): this server page is only a static shell. The user's loans are private,
// change after every action and need an optimistic UI, so they are fetched in the browser with
// TanStack Query (through our /api/bookings Route Handler). The proxy redirects anonymous users to /login.
export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">My loans</h1>
        <Greeting />
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Dashboard />
      </Suspense>
    </div>
  );
}
