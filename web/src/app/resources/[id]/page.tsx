import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getResource, listAllResources } from "@/lib/api";
import UnitGrid, { availabilityLabel } from "@/components/UnitGrid";
import ResourceCard from "@/components/ResourceCard";
import { assetCode, type Resource } from "@/lib/types";

// ISR: each detail page is static HTML, regenerated in the background at most every 60 seconds.
// Equipment details rarely change, but the available count should not be stale for long.
export const revalidate = 60;

// Pre-render every catalogue item at build time; new ids are generated on their first request.
export async function generateStaticParams() {
  try {
    const items = await listAllResources({ next: { revalidate: 60 } });
    return items.map((r) => ({ id: String(r.id) }));
  } catch {
    return []; // API unreachable at build time: pages are then generated on demand.
  }
}

export async function generateMetadata({ params }: PageProps<"/resources/[id]">): Promise<Metadata> {
  const { id } = await params;
  const r = await getResource(id);
  if (!r) return { title: "Equipment not found", robots: { index: false } };
  const description = `${r.name} in the ${r.lab}, COMSATS. ${availabilityLabel(r)}. ${r.description}`.slice(0, 160);
  return {
    title: `${r.name} (${r.lab})`,
    description,
    alternates: { canonical: `/resources/${r.id}` },
    openGraph: { title: r.name, description },
  };
}

async function getRelated(r: Resource) {
  try {
    const all = await listAllResources({ next: { revalidate: 60 } });
    return all.filter((x) => x.id !== r.id && (x.category === r.category || x.lab === r.lab)).slice(0, 3);
  } catch {
    return [];
  }
}

export default async function ResourceDetail({ params }: PageProps<"/resources/[id]">) {
  const { id } = await params;
  const r = await getResource(id);
  if (!r) notFound(); // -> app/resources/[id]/not-found.tsx

  const related = await getRelated(r);
  const out = r.availableQuantity === 0;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: r.name,
    description: r.description,
    sku: assetCode(r.id),
    category: r.category,
    brand: { "@type": "Organization", name: "COMSATS University Islamabad" },
  };

  return (
    <article className="space-y-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex flex-wrap gap-2">
          <li><Link href="/resources" className="hover:text-ink hover:underline">Equipment</Link></li>
          <li aria-hidden="true">/</li>
          <li><Link href={`/resources?category=${encodeURIComponent(r.category)}`} className="hover:text-ink hover:underline">{r.category}</Link></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">{r.name}</li>
        </ol>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <p className="font-mono text-sm text-muted">{assetCode(r.id)}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-[2.6rem] sm:leading-tight">{r.name}</h1>
          <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-muted">{r.description}</p>
          <dl className="mt-8 grid max-w-md grid-cols-2 gap-y-4 border-t border-line pt-6 text-[15px]">
            <dt className="text-muted">Lab</dt>
            <dd className="font-medium">{r.lab}</dd>
            <dt className="text-muted">Category</dt>
            <dd className="font-medium">{r.category}</dd>
            <dt className="text-muted">Total units</dt>
            <dd className="font-mono font-medium">{r.totalQuantity}</dd>
            <dt className="text-muted">On loan</dt>
            <dd className="font-mono font-medium">{r.onLoan}</dd>
          </dl>
        </div>

        <aside className="h-fit rounded-lg border border-line bg-surface p-6">
          <h2 className="font-semibold">Stock</h2>
          <p className={`mt-1 font-mono text-2xl font-medium ${out ? "text-danger" : ""}`}>{availabilityLabel(r)}</p>
          <div className="mt-5">
            <UnitGrid availableQuantity={r.availableQuantity} totalQuantity={r.totalQuantity} size="lg" />
          </div>
          <p className="mt-3 text-sm text-muted">Yellow cells are on the shelf, hatched cells are out on loan.</p>
          {out ? (
            <p className="mt-6 rounded border border-line bg-canvas px-4 py-3 text-sm">
              Every unit is out on loan. Check back later, or look at similar equipment below.
            </p>
          ) : (
            <Link
              href={`/dashboard?equipment=${r.id}`}
              className="mt-6 block rounded bg-ink px-4 py-3 text-center font-medium text-white hover:bg-ink/85"
            >
              Request a loan
            </Link>
          )}
          <p className="mt-4 text-xs text-muted">Stock on this page refreshes at most every 60 seconds.</p>
        </aside>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-title">
          <h2 id="related-title" className="text-xl font-semibold tracking-tight">Similar equipment</h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((x) => <li key={x.id} className="flex"><ResourceCard resource={x} /></li>)}
          </ul>
        </section>
      )}
    </article>
  );
}
