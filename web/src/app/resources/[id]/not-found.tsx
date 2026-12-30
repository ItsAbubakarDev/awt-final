import Link from "next/link";

export default function ResourceNotFound() {
  return (
    <div className="mx-auto max-w-lg py-16">
      <p className="font-mono text-sm text-muted">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">That equipment is not in the catalogue</h1>
      <p className="mt-3 text-lg text-muted">The asset may have been retired, or the link has a typo. Search the catalogue to find what you need.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/resources" className="rounded bg-ink px-5 py-3 font-medium text-white hover:bg-ink/85">Browse equipment</Link>
        <Link href="/" className="rounded border border-ink/30 bg-surface px-5 py-3 font-medium hover:border-ink">Go to the home page</Link>
      </div>
    </div>
  );
}
