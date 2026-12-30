import Link from "next/link";

export default function StaffNav({ current }: { current: "loans" | "inventory" }) {
  const item = (href: string, label: string, key: typeof current) => (
    <Link
      href={href}
      aria-current={current === key ? "page" : undefined}
      className={`border-b-[3px] px-1 pb-3 font-medium ${current === key ? "border-tag text-ink" : "border-transparent text-muted hover:text-ink"}`}
    >
      {label}
    </Link>
  );
  return (
    <nav aria-label="Staff sections" className="flex gap-6 border-b border-line">
      {item("/staff", "Loan requests", "loans")}
      {item("/staff/equipment", "Inventory", "inventory")}
    </nav>
  );
}
