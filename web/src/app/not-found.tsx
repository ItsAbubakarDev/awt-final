import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md space-y-4 py-16 text-center">
      <p className="font-mono text-6xl font-semibold text-accent">404</p>
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <Link href="/" className="inline-block rounded-md bg-ink px-4 py-2 text-sm font-medium text-white">Go home</Link>
    </div>
  );
}
