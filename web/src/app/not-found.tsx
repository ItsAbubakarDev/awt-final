import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-16">
      <p className="font-mono text-sm text-muted">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">This page does not exist</h1>
      <p className="mt-3 text-lg text-muted">Check the address, or start again from the equipment catalogue.</p>
      <Link href="/resources" className="mt-8 inline-block rounded bg-ink px-5 py-3 font-medium text-white hover:bg-ink/85">Browse equipment</Link>
    </div>
  );
}
