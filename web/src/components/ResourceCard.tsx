import Link from "next/link";
import type { Resource } from "@/lib/types";

export function availabilityLabel(r: Pick<Resource, "availableQuantity" | "totalQuantity">) {
  return r.availableQuantity === 0 ? "None available" : `${r.availableQuantity} of ${r.totalQuantity} available`;
}

export default function ResourceCard({ resource }: { resource: Resource }) {
  const out = resource.availableQuantity === 0;
  return (
    <Link
      href={`/resources/${resource.id}`}
      className="group flex flex-col rounded-xl border border-ink/10 bg-white p-5 transition hover:border-accent/50 hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold group-hover:text-accent">{resource.name}</h3>
        <span
          data-testid="availability"
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
            out ? "bg-red-100 text-red-700" : "bg-accent-soft text-accent"
          }`}
        >
          {availabilityLabel(resource)}
        </span>
      </div>
      <p className="mt-1 text-sm text-ink/60">
        {resource.category} · {resource.lab}
      </p>
      <p className="mt-3 line-clamp-2 text-sm text-ink/75">{resource.description}</p>
    </Link>
  );
}
