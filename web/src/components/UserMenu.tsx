"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

/** Client Component: reads the session in the browser so the shared layout stays static. */
export default function UserMenu() {
  const { data: session, status } = useSession();
  if (status === "loading") return <span className="text-sm text-ink/40">…</span>;
  if (!session) {
    return (
      <Link href="/login" className="rounded-md bg-ink px-3 py-1.5 text-sm font-medium text-white hover:bg-ink/85">
        Log in
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-3 text-sm">
      <span>
        {session.user.name}{" "}
        <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">{session.user.role}</span>
      </span>
      <button onClick={() => signOut({ callbackUrl: "/" })} className="text-ink/60 underline-offset-2 hover:underline">
        Log out
      </button>
    </div>
  );
}
