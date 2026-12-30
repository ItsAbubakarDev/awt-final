import Link from "next/link";
import UnitGrid from "@/components/UnitGrid";
import { listAllResources } from "@/lib/api";
import type { Resource } from "@/lib/types";

// SSG: rendered once at build time. The stock board is a build-time snapshot of the catalogue
// (fetch is cached with force-cache), so the page is plain static HTML on the CDN.
export const dynamic = "force-static";

async function getCatalogue(): Promise<Resource[]> {
  try {
    return await listAllResources({ cache: "force-cache" });
  } catch {
    return []; // API unreachable at build time: the page still builds, without the board.
  }
}

const steps = [
  { title: "Find it", text: "Search by name, lab or category and check the unit cells to see what is on the shelf." },
  { title: "Request units", text: "Choose how many you need and when you will bring them back. Units are held for you straight away." },
  { title: "Collect", text: "Lab staff confirm the request. Your loan turns to Ready to collect on your dashboard." },
  { title: "Return", text: "Hand the kit back and staff close the loan. The units go back on the shelf for the next student." },
];

export default async function Home() {
  const items = await getCatalogue();
  const labs = Object.entries(
    items.reduce<Record<string, { items: number; units: number }>>((acc, r) => {
      acc[r.lab] = { items: (acc[r.lab]?.items ?? 0) + 1, units: (acc[r.lab]?.units ?? 0) + r.totalQuantity };
      return acc;
    }, {}),
  ).sort((a, b) => b[1].items - a[1].items);
  const units = items.reduce((n, r) => n + r.totalQuantity, 0);
  const board = [...items].sort((a, b) => b.totalQuantity - a.totalQuantity).filter((r) => r.totalQuantity <= 20).slice(0, 6);

  return (
    <div className="space-y-20">
      <section className="grid items-start gap-12 lg:grid-cols-[1.1fr_1fr]">
        <div className="pt-4">
          <h1 className="text-[2.6rem] font-semibold leading-[1.08] tracking-tight sm:text-[3.4rem]">
            Borrow lab equipment without the paperwork queue.
          </h1>
          <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-muted">
            {items.length > 0
              ? `${items.length} kinds of equipment and ${units} units across ${labs.length} COMSATS labs. See what is on the shelf, request it, and collect it once lab staff confirm.`
              : "See what is on the shelf in COMSATS labs, request it, and collect it once lab staff confirm."}
          </p>
          <form action="/resources" role="search" className="mt-8 flex max-w-[34rem] gap-2">
            <label htmlFor="hero-q" className="sr-only">Search equipment</label>
            <input
              id="hero-q"
              name="q"
              type="search"
              placeholder="Search for an Arduino, an oscilloscope, a lab…"
              className="min-w-0 flex-1 rounded border border-ink/25 bg-surface px-4 py-3"
            />
            <button className="rounded bg-ink px-5 py-3 font-medium text-white hover:bg-ink/85">Search</button>
          </form>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[15px]">
            <Link href="/resources" className="font-medium text-link underline-offset-2 hover:underline">
              Browse all equipment
            </Link>
            <Link href="/resources?available=1" className="font-medium text-link underline-offset-2 hover:underline">
              Only what is available now
            </Link>
            <Link href="/register" className="font-medium text-link underline-offset-2 hover:underline">
              Create a student account
            </Link>
          </div>
        </div>

        {board.length > 0 && (
          <aside aria-labelledby="board-title" className="rounded-lg border border-line bg-surface">
            <div className="flex items-baseline justify-between border-b border-line px-5 py-4">
              <h2 id="board-title" className="font-semibold">On the shelf</h2>
              <p className="text-xs text-muted">Yellow cells are free units</p>
            </div>
            <ul className="divide-y divide-line">
              {board.map((r) => (
                <li key={r.id} className="px-5 py-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <Link href={`/resources/${r.id}`} className="font-medium hover:underline">{r.name}</Link>
                    <span className="shrink-0 font-mono text-sm text-muted">{r.availableQuantity}/{r.totalQuantity}</span>
                  </div>
                  <div className="mt-2.5">
                    <UnitGrid availableQuantity={r.availableQuantity} totalQuantity={r.totalQuantity} />
                  </div>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </section>

      <section aria-labelledby="how-title">
        <h2 id="how-title" className="text-2xl font-semibold tracking-tight">How a loan works</h2>
        <ol className="mt-8 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="bg-surface p-6">
              <span className="grid h-8 w-8 place-items-center rounded-full border-2 border-ink font-mono text-sm font-medium">{i + 1}</span>
              <h3 className="mt-4 font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {labs.length > 0 && (
        <section aria-labelledby="labs-title">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="labs-title" className="text-2xl font-semibold tracking-tight">Labs on the system</h2>
            <Link href="/resources" className="font-medium text-link hover:underline">See all equipment</Link>
          </div>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {labs.map(([lab, c]) => (
              <li key={lab}>
                <Link
                  href={`/resources?q=${encodeURIComponent(lab)}`}
                  className="flex items-baseline justify-between rounded-lg border border-line bg-surface px-5 py-4 hover:border-ink/40"
                >
                  <span className="font-medium">{lab}</span>
                  <span className="text-sm text-muted">
                    {c.items} {c.items === 1 ? "item" : "items"}, {c.units} units
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
