import Logo from "./Logo";

/** Shared frame for the log-in and sign-up pages. */
export default function AuthShell({ title, intro, children, aside }: { title: string; intro: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-4xl gap-10 md:grid-cols-[1fr_minmax(0,26rem)] md:items-start">
      <div className="md:pt-6">
        <Logo className="h-12 w-12" />
        <h1 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-sm text-lg leading-relaxed text-muted">{intro}</p>
        {aside}
      </div>
      <div className="rounded-lg border border-line bg-surface p-6 sm:p-8">{children}</div>
    </div>
  );
}
