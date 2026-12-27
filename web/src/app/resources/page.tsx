import Link from "next/link";
import type { Metadata } from "next";
import ResourceCard from "@/components/ResourceCard";
import { listResources } from "@/lib/api";

export const metadata: Metadata = { title: "Equipment" };

// SSR (dynamic, not cached): the result depends on ?q= and ?page=, and availability changes with every loan,
// so the page is rendered on every request with a no-store fetch.
export const dynamic = "force-dynamic";

export default async function ResourcesPage({ searchParams }: PageProps<"/resources">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const { data, meta } = await listResources(q, page);

  const href = (p: number) => `/resources?${new URLSearchParams({ ...(q && { q }), page: String(p) })}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Lab equipment</h1>
          <p className="text-ink/60">{meta.total} item{meta.total === 1 ? "" : "s"}{q && <> matching &ldquo;{q}&rdquo;</>}</p>
        </div>
        {/* A plain GET form: search works without client JavaScript and stays server-rendered. */}
        <form action="/resources" className="flex gap-2" role="search">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search name, lab, category…"
            aria-label="Search equipment"
            className="w-64 rounded-md border border-ink/20 bg-white px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <button className="rounded-md bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/85">Search</button>
        </form>
      </div>

      {data.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink/20 p-10 text-center text-ink/60">
          No equipment found. <Link href="/resources" className="text-accent underline">Clear search</Link>
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((r) => <ResourceCard key={r.id} resource={r} />)}
        </div>
      )}

      <nav className="flex items-center justify-between text-sm" aria-label="Pagination">
        {meta.page > 1 ? <Link href={href(meta.page - 1)} className="rounded-md border border-ink/20 px-3 py-1.5 hover:border-ink/40">← Previous</Link> : <span />}
        <span className="text-ink/60">Page {meta.page} of {meta.totalPages}</span>
        {meta.page < meta.totalPages ? <Link href={href(meta.page + 1)} className="rounded-md border border-ink/20 px-3 py-1.5 hover:border-ink/40">Next →</Link> : <span />}
      </nav>
    </div>
  );
}
