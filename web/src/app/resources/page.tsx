import Link from "next/link";
import type { Metadata } from "next";
import ResourceCard from "@/components/ResourceCard";
import { listCategories, listResources } from "@/lib/api";

export const metadata: Metadata = {
  title: "Lab equipment catalogue",
  description: "Search COMSATS lab equipment by name, lab or category, filter by what is available now, and request a loan.",
  alternates: { canonical: "/resources" },
};

// SSR (dynamic, not cached): the result depends on ?q=, ?category=, ?available= and ?page=, and availability
// changes with every loan, so the page is rendered on every request with no-store fetches.
export const dynamic = "force-dynamic";

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v.trim() : "");

export default async function ResourcesPage({ searchParams }: PageProps<"/resources">) {
  const sp = await searchParams;
  const q = one(sp.q);
  const category = one(sp.category);
  const available = one(sp.available) === "1";
  const page = Math.max(1, Number(sp.page) || 1);

  const [{ data, meta }, categories] = await Promise.all([
    listResources({ q, page, category, available }),
    listCategories(),
  ]);

  const href = (over: Record<string, string | number | null>) => {
    const p = new URLSearchParams();
    const merged = { q, category, available: available ? "1" : "", page: "", ...over };
    for (const [k, v] of Object.entries(merged)) {
      if (v === null || v === "" || (k === "page" && String(v) === "1")) continue;
      p.set(k, String(v));
    }
    const s = p.toString();
    return s ? `/resources?${s}` : "/resources";
  };
  const filtered = Boolean(q || category || available);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Lab equipment</h1>
          <p className="mt-2 text-muted" aria-live="polite">
            {meta.total} {meta.total === 1 ? "result" : "results"}
            {q && <> for &ldquo;{q}&rdquo;</>}
            {category && <> in {category}</>}
            {available && <>, available now</>}
          </p>
        </div>
        {/* Plain GET form: search works without client JavaScript and stays server-rendered. */}
        <form action="/resources" role="search" className="flex w-full gap-2 lg:w-auto">
          {category && <input type="hidden" name="category" value={category} />}
          {available && <input type="hidden" name="available" value="1" />}
          <label htmlFor="q" className="sr-only">Search equipment</label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Arduino, oscilloscope, IoT Lab…"
            className="min-w-0 flex-1 rounded border border-line bg-surface px-3.5 py-2.5 lg:w-80"
          />
          <button className="rounded bg-ink px-5 py-2.5 font-medium text-white hover:bg-ink/85">Search</button>
        </form>
      </div>

      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <aside aria-label="Filters" className="space-y-6">
          <Link
            href={href({ available: available ? "" : "1", page: 1 })}
            role="switch"
            aria-checked={available}
            className="flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3 text-sm font-medium"
          >
            <span className={`relative h-5 w-9 rounded-full border ${available ? "border-ink bg-ink" : "border-line bg-canvas"}`}>
              <span className={`absolute top-0.5 h-3.5 w-3.5 rounded-full ${available ? "left-[18px] bg-tag" : "left-0.5 bg-muted"}`} />
            </span>
            Available now only
          </Link>
          <nav aria-label="Categories">
            <h2 className="px-1 text-sm font-semibold">Category</h2>
            <ul className="mt-2 space-y-0.5 text-[15px]">
              <li>
                <Link
                  href={href({ category: "", page: 1 })}
                  aria-current={!category ? "true" : undefined}
                  className={`flex justify-between rounded px-3 py-1.5 ${!category ? "bg-ink font-medium text-white" : "hover:bg-surface"}`}
                >
                  All categories
                </Link>
              </li>
              {categories.map((c) => (
                <li key={c.category}>
                  <Link
                    href={href({ category: c.category, page: 1 })}
                    aria-current={category === c.category ? "true" : undefined}
                    className={`flex justify-between gap-2 rounded px-3 py-1.5 ${category === c.category ? "bg-ink font-medium text-white" : "hover:bg-surface"}`}
                  >
                    <span>{c.category}</span>
                    <span className={category === c.category ? "text-white/80" : "text-muted"}>{c.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div className="space-y-8">
          {data.length === 0 ? (
            <div className="rounded-lg border border-dashed border-ink/25 bg-surface p-10 text-center">
              <p className="font-medium">No equipment matches these filters.</p>
              <p className="mt-1 text-muted">Try another word, or clear the filters to see the whole catalogue.</p>
              {filtered && (
                <Link href="/resources" className="mt-4 inline-block rounded bg-ink px-4 py-2 font-medium text-white">
                  Clear filters
                </Link>
              )}
            </div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {data.map((r) => (
                <li key={r.id} className="flex"><ResourceCard resource={r} /></li>
              ))}
            </ul>
          )}

          {meta.totalPages > 1 && (
            <nav aria-label="Pagination" className="flex flex-wrap items-center gap-2">
              {meta.page > 1 && (
                <Link href={href({ page: meta.page - 1 })} className="rounded border border-line bg-surface px-3 py-2 text-sm font-medium hover:border-ink">
                  Previous
                </Link>
              )}
              {Array.from({ length: meta.totalPages }, (_, i) => i + 1).map((p) => (
                <Link
                  key={p}
                  href={href({ page: p })}
                  aria-label={`Page ${p}`}
                  aria-current={p === meta.page ? "page" : undefined}
                  className={`grid h-10 min-w-10 place-items-center rounded border px-3 font-mono text-sm ${p === meta.page ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-ink"}`}
                >
                  {p}
                </Link>
              ))}
              {meta.page < meta.totalPages && (
                <Link href={href({ page: meta.page + 1 })} className="rounded border border-line bg-surface px-3 py-2 text-sm font-medium hover:border-ink">
                  Next
                </Link>
              )}
              <span className="ml-auto text-sm text-muted">Page {meta.page} of {meta.totalPages}</span>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
