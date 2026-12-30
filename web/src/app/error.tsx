"use client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg py-16">
      <h1 className="text-3xl font-semibold tracking-tight">The equipment service did not respond</h1>
      <p className="mt-3 text-lg text-muted">
        The booking API could not be reached. Try again in a few seconds.
        {error.digest && <span className="mt-2 block font-mono text-xs">Reference: {error.digest}</span>}
      </p>
      <button onClick={reset} className="mt-8 rounded bg-ink px-5 py-3 font-medium text-white hover:bg-ink/85">Try again</button>
    </div>
  );
}
