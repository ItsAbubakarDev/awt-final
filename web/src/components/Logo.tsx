/** Logo mark: an asset tag with a punched hole, the thing taped to every piece of lab kit. */
export default function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M4 6a2 2 0 0 1 2-2h14l8 8v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#f4c430" stroke="#0f1c2e" strokeWidth="2" />
      <circle cx="21.5" cy="10.5" r="2.2" fill="#0f1c2e" />
      <path d="M9 17h10M9 22h6" stroke="#0f1c2e" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
