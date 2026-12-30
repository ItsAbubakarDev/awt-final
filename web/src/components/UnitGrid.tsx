import type { Resource } from "@/lib/types";

type Props = Pick<Resource, "availableQuantity" | "totalQuantity"> & { size?: "sm" | "lg" };

export function availabilityLabel(r: Pick<Resource, "availableQuantity" | "totalQuantity">) {
  return r.availableQuantity === 0 ? "None available" : `${r.availableQuantity} of ${r.totalQuantity} available`;
}

/**
 * Stock shown as a row of unit cells, like a parts-bin label: yellow = on the shelf, hatched = on loan.
 * Large stocks (> 30 units) fall back to a bar so the card stays compact.
 */
export default function UnitGrid({ availableQuantity, totalQuantity, size = "sm" }: Props) {
  const label = `${availabilityLabel({ availableQuantity, totalQuantity })} (${totalQuantity - availableQuantity} on loan)`;
  if (totalQuantity > 30) {
    const pct = totalQuantity ? (availableQuantity / totalQuantity) * 100 : 0;
    return (
      <div role="img" aria-label={label} className={`overflow-hidden rounded-sm border border-tag-edge/60 bg-surface ${size === "lg" ? "h-5" : "h-3"}`}>
        <div className="h-full bg-tag" style={{ width: `${pct}%` }} />
      </div>
    );
  }
  const cell = size === "lg" ? "h-6 w-6" : "h-3 w-3";
  return (
    <div role="img" aria-label={label} className={`flex flex-wrap ${size === "lg" ? "gap-1.5" : "gap-1"}`}>
      {Array.from({ length: totalQuantity }, (_, i) => (
        <span
          key={i}
          className={`${cell} rounded-[2px] border ${i < availableQuantity ? "border-tag-edge bg-tag" : "cell-out border-line bg-surface"}`}
        />
      ))}
    </div>
  );
}
