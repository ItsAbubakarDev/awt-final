import type { BookingStatus } from "@/lib/types";

const style: Record<BookingStatus, string> = {
  pending: "bg-[#fff1cc] text-[#7a4f00] border-[#e8c66a]",
  confirmed: "bg-[#dbe7ff] text-[#1e3a8a] border-[#a9c0f5]",
  completed: "bg-ok-soft text-ok border-[#9fd4b5]",
  cancelled: "bg-canvas text-muted border-line",
};

const label: Record<BookingStatus, string> = {
  pending: "Awaiting staff",
  confirmed: "Ready to collect",
  completed: "Returned",
  cancelled: "Cancelled",
};

export default function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${style[status]}`}>
      {label[status]}
    </span>
  );
}
