import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Staff only", robots: { index: false } };
export const dynamic = "force-static";

export default function Forbidden() {
  return (
    <div className="mx-auto max-w-lg py-16">
      <p className="font-mono text-sm text-danger">403</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Lab staff only</h1>
      <p className="mt-3 text-lg text-muted">Loan requests and inventory are managed by lab staff. Your student account can request and track loans.</p>
      <Link href="/dashboard" className="mt-8 inline-block rounded bg-ink px-5 py-3 font-medium text-white hover:bg-ink/85">Go to my loans</Link>
    </div>
  );
}
