"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";

/** Client Component: role-aware links and the account menu. Reads the session in the browser so the layout stays static. */
export default function NavLinks() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const role = session?.user.role;
  const links = [
    { href: "/resources", label: "Equipment" },
    ...(role === "student" ? [{ href: "/dashboard", label: "My loans" }] : []),
    ...(role === "staff" || role === "admin"
      ? [{ href: "/staff", label: "Staff desk" }]
      : []),
  ];
  const isActive = (href: string) => pathname.startsWith(href);
  const linkClass = (href: string) =>
    `rounded px-1 py-1 text-[15px] ${isActive(href) ? "font-semibold text-ink underline decoration-tag decoration-[3px] underline-offset-[10px]" : "text-muted hover:text-ink"}`;

  const account =
    status === "loading" ? (
      <span className="h-9 w-32" aria-hidden="true" />
    ) : session ? (
      <div className="flex items-center gap-4 text-sm">
        <span className="text-right leading-tight">
          <span className="block font-medium">{session.user.name}</span>
          <span className="block text-xs text-muted">{session.user.role === "student" ? "Student" : "Lab staff"} account</span>
        </span>
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="rounded border border-line px-3 py-1.5 font-medium hover:border-ink"
        >
          Log out
        </button>
      </div>
    ) : (
      <div className="flex items-center gap-2 text-sm">
        <Link href="/login" className="rounded px-3 py-2 font-medium hover:bg-canvas">Log in</Link>
        <Link href="/register" className="rounded bg-ink px-3.5 py-2 font-medium text-white hover:bg-ink/85">Create account</Link>
      </div>
    );

  return (
    <>
      <ul className="hidden items-center gap-6 md:flex">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} aria-current={isActive(l.href) ? "page" : undefined} className={linkClass(l.href)}>
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
      <div className="ml-auto hidden md:block">{account}</div>

      <button
        className="ml-auto rounded border border-line p-2 md:hidden"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((o) => !o)}
      >
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true">
          {open ? (
            <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          ) : (
            <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          )}
        </svg>
      </button>
      {open && (
        <div id="mobile-menu" className="absolute inset-x-0 top-16 border-b border-line bg-surface px-5 pb-5 shadow-sm md:hidden">
          <ul className="flex flex-col py-2">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setOpen(false)} aria-current={isActive(l.href) ? "page" : undefined} className="block border-b border-line py-3 font-medium">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="pt-3">{account}</div>
        </div>
      )}
    </>
  );
}
