import Link from "next/link";
import { assetCode, type Resource } from "@/lib/types";
import UnitGrid, { availabilityLabel } from "./UnitGrid";

export { availabilityLabel };

export default function ResourceCard({ resource }: { resource: Resource }) {
  const out = resource.availableQuantity === 0;
  return (
    <article className="group relative flex w-full flex-col rounded-lg border border-line bg-surface p-5 hover:border-ink/40">
      <div className="flex items-center justify-between gap-3 text-xs text-muted">
        <span className="font-mono">{assetCode(resource.id)}</span>
        <span>{resource.category}</span>
      </div>
      <h3 className="mt-3 text-lg font-semibold leading-snug">
        <Link href={`/resources/${resource.id}`} className="after:absolute after:inset-0 group-hover:underline">
          {resource.name}
        </Link>
      </h3>
      <p className="text-sm text-muted">{resource.lab}</p>
      <div className="mt-auto pt-5">
        <UnitGrid availableQuantity={resource.availableQuantity} totalQuantity={resource.totalQuantity} />
        <p
          data-testid="availability"
          className={`mt-2 font-mono text-sm ${out ? "font-medium text-danger" : "text-ink"}`}
        >
          {availabilityLabel(resource)}
        </p>
      </div>
    </article>
  );
}
