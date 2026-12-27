import Link from "next/link";

// SSG: no data and no request-time input, so it is rendered once at build time and served from the CDN.
export const dynamic = "force-static";

const steps = [
  { n: "01", title: "Browse", text: "Search the equipment catalogue and check how many units are free right now." },
  { n: "02", title: "Request a loan", text: "Pick the equipment and the number of units. The API refuses if not enough units are left." },
  { n: "03", title: "Track it", text: "Follow your loan from pending to confirmed to completed on your dashboard." },
];

export default function Home() {
  return (
    <div className="space-y-14">
      <section className="space-y-5 pt-6">
        <p className="text-sm font-medium uppercase tracking-widest text-accent">Campus Resource Booking Service</p>
        <h1 className="max-w-2xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Borrow lab equipment without the paperwork.
        </h1>
        <p className="max-w-xl text-lg text-ink/70">
          Arduino kits, oscilloscopes, Raspberry Pis and more from COMSATS labs. Students request units online; lab staff
          confirm and close loans.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/resources" className="rounded-md bg-accent px-5 py-2.5 font-medium text-white hover:bg-accent/90">
            Browse equipment
          </Link>
          <Link href="/dashboard" className="rounded-md border border-ink/20 px-5 py-2.5 font-medium hover:border-ink/40">
            My loans
          </Link>
          <Link href="/login" className="px-2 py-2.5 font-medium text-ink/70 underline-offset-4 hover:underline">
            Log in
          </Link>
        </div>
      </section>

      <section className="grid gap-5 sm:grid-cols-3">
        {steps.map((s) => (
          <div key={s.n} className="rounded-xl border border-ink/10 bg-white p-5">
            <p className="font-mono text-sm text-accent">{s.n}</p>
            <h2 className="mt-2 font-semibold">{s.title}</h2>
            <p className="mt-1 text-sm text-ink/70">{s.text}</p>
          </div>
        ))}
      </section>

      <p className="text-sm text-ink/50">Test accounts: student1 / pass1234 and staff1 / pass1234.</p>
    </div>
  );
}
