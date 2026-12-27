import Link from "next/link";

export const dynamic = "force-static";

export default function Forbidden() {
  return (
    <div className="mx-auto max-w-md space-y-4 py-16 text-center">
      <p className="font-mono text-6xl font-semibold text-red-600">403</p>
      <h1 className="text-2xl font-semibold">Staff only</h1>
      <p className="text-ink/60">This area is for lab staff. Log in with a staff account to continue.</p>
      <Link href="/dashboard" className="inline-block rounded-md bg-ink px-4 py-2 text-sm font-medium text-white">Back to my loans</Link>
    </div>
  );
}
