"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";

export default function LoginForm() {
  const callbackUrl = useSearchParams().get("callbackUrl") || "/dashboard";
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    setError("");
    const res = await signIn("credentials", {
      username: form.get("username"),
      password: form.get("password"),
      redirect: false,
    });
    setPending(false);
    if (res?.error) return setError("Wrong username or password.");
    // Full navigation (not router.push): the client router may hold a prefetch of /dashboard made while
    // logged out (a redirect to /login). A fresh request lets the proxy see the new session cookie.
    window.location.assign(callbackUrl.startsWith("/") ? callbackUrl : "/dashboard");
  }

  const field = "w-full rounded-md border border-ink/20 bg-white px-3 py-2 outline-none focus:border-accent";
  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-ink/10 bg-white p-5">
      <div className="space-y-1">
        <label htmlFor="username" className="text-sm font-medium">Username</label>
        <input id="username" name="username" required autoComplete="username" className={field} />
      </div>
      <div className="space-y-1">
        <label htmlFor="password" className="text-sm font-medium">Password</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className={field} />
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button disabled={pending} className="w-full rounded-md bg-ink px-4 py-2 font-medium text-white hover:bg-ink/85 disabled:opacity-60">
        {pending ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
