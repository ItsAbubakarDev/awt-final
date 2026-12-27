import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { apiFetch, getResource } from "@/lib/api";
import { availabilityLabel } from "@/components/ResourceCard";
import type { Paginated, Resource } from "@/lib/types";

// ISR: each detail page is static HTML, regenerated in the background at most every 60 seconds.
// Equipment details rarely change, but the available count should not be stale for long.
export const revalidate = 60;

// Pre-render the first page of equipment at build time; other ids are generated on first request.
export async function generateStaticParams() {
  try {
    const { data } = await apiFetch<Paginated<Resource>>("/resources?limit=20", { next: { revalidate: 60 } });
    return data.map((r) => ({ id: String(r.id) }));
  } catch {
    return []; // API unreachable at build time: pages are then generated on demand.
  }
}

export async function generateMetadata({ params }: PageProps<"/resources/[id]">): Promise<Metadata> {
  const r = await getResource((await params).id);
  return { title: r?.name ?? "Not found" };
}

export default async function ResourceDetail({ params }: PageProps<"/resources/[id]">) {
  const { id } = await params;
  const r = await getResource(id);
  if (!r) notFound(); // -> app/resources/[id]/not-found.tsx

  const pct = r.totalQuantity ? Math.round((r.availableQuantity / r.totalQuantity) * 100) : 0;
  return (
    <article className="space-y-6">
      <Link href="/resources" className="text-sm text-ink/60 hover:text-accent">← All equipment</Link>
      <div>
        <p className="text-sm font-medium uppercase tracking-widest text-accent">{r.category}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{r.name}</h1>
        <p className="mt-1 text-ink/60">{r.lab}</p>
      </div>
      <p className="max-w-2xl text-lg text-ink/80">{r.description}</p>

      <div className="max-w-md rounded-xl border border-ink/10 bg-white p-5">
        <div className="flex justify-between text-sm">
          <span className="font-medium">{availabilityLabel(r)}</span>
          <span className="text-ink/60">{r.onLoan} on loan</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-ink/10">
          <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
        </div>
        <Link
          href={`/dashboard?equipment=${r.id}`}
          className="mt-5 inline-block rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90"
        >
          Request a loan
        </Link>
      </div>
      <p className="text-xs text-ink/40">Availability refreshes at most every 60 seconds on this page.</p>
    </article>
  );
}
