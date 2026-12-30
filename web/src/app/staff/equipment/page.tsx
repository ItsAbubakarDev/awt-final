import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getServerToken } from "@/lib/auth-server";
import { isStaffRole } from "@/lib/auth";
import { listAllResources } from "@/lib/api";
import StaffNav from "@/components/staff/StaffNav";
import { AddEquipmentForm, EquipmentRow } from "@/components/staff/EquipmentForms";

export const metadata: Metadata = { title: "Inventory", robots: { index: false, follow: false } };

// SSR (dynamic, not cached): staff-only management view, always the live stock. Role re-checked on the server.
export const dynamic = "force-dynamic";

export default async function InventoryPage({ searchParams }: PageProps<"/staff/equipment">) {
  const token = await getServerToken();
  if (!token) redirect("/login?callbackUrl=/staff/equipment");
  if (!isStaffRole(token.role)) redirect("/forbidden");

  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const items = await listAllResources({ cache: "no-store" });
  const categories = [...new Set(items.map((r) => r.category))].sort();
  const labs = [...new Set(items.map((r) => r.lab).filter(Boolean))].sort();
  const shown = items.filter((r) => !q || `${r.name} ${r.category} ${r.lab}`.toLowerCase().includes(q));
  const empty = items.filter((r) => r.availableQuantity === 0).length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Inventory</h1>
        <p className="mt-2 text-muted">
          {items.length} items in the catalogue{empty > 0 && <>, {empty} with every unit out on loan</>}.
        </p>
      </div>
      <StaffNav current="inventory" />
      <AddEquipmentForm />
      <datalist id="category-options">{categories.map((c) => <option key={c} value={c} />)}</datalist>
      <datalist id="lab-options">{labs.map((l) => <option key={l} value={l} />)}</datalist>
      <form action="/staff/equipment" role="search" className="flex gap-2">
        <label htmlFor="inv-q" className="sr-only">Filter inventory</label>
        <input id="inv-q" name="q" type="search" defaultValue={q} placeholder="Filter by name, category or lab" className="w-full max-w-sm rounded border border-line bg-surface px-3 py-2 text-sm" />
        <button className="rounded border border-ink px-3 py-2 text-sm font-medium">Filter</button>
      </form>
      <ul className="divide-y divide-line rounded-lg border border-line bg-surface" aria-label="Inventory">
        {shown.map((r) => <EquipmentRow key={`${r.id}-${r.updatedAt}`} r={r} />)}
      </ul>
    </div>
  );
}
