import Link from "next/link";

export default function ResourceNotFound() {
  return (
    <div className="mx-auto max-w-md space-y-4 py-16 text-center">
      <p className="font-mono text-6xl font-semibold text-accent">404</p>
      <h1 className="text-2xl font-semibold">We couldn&rsquo;t find that equipment</h1>
      <p className="text-ink/60">It may have been removed from the catalogue, or the link is wrong.</p>
      <Link href="/resources" className="inline-block rounded-md bg-ink px-4 py-2 text-sm font-medium text-white">
        Browse all equipment
      </Link>
    </div>
  );
}
