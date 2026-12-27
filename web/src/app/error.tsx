"use client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md space-y-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-ink/60">The booking API may be waking up or unreachable. {error.digest && <span className="font-mono text-xs">({error.digest})</span>}</p>
      <button onClick={reset} className="rounded-md bg-ink px-4 py-2 text-sm font-medium text-white">Try again</button>
    </div>
  );
}
