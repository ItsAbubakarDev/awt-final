"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import Field from "@/components/Field";

export default function LoginForm() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const username = String(form.get("username") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (!username || !password) return setError("Enter your username and password.");
    setPending(true);
    setError("");
    const res = await signIn("credentials", { username, password, redirect: false });
    if (!res || res.error) {
      setPending(false);
      return setError("That username and password do not match an account.");
    }
    // Full navigation (not router.push): the client router may hold a prefetch of /dashboard made while
    // logged out (a redirect to /login). A fresh request lets the proxy see the new session cookie.
    // Read the return address only now, so the form itself can be server-rendered (no layout shift).
    const raw = new URLSearchParams(window.location.search).get("callbackUrl") || "/dashboard";
    window.location.assign(raw.startsWith("/") && !raw.startsWith("//") ? raw : "/dashboard");
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <Field id="username" label="Username or email" autoComplete="username" autoCapitalize="none" required />
      <Field id="password" label="Password" type="password" autoComplete="current-password" required />
      {error && (
        <p role="alert" className="rounded border border-danger/40 bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
          {error}
        </p>
      )}
      <button disabled={pending} className="w-full rounded bg-ink px-4 py-3 font-medium text-white hover:bg-ink/85 disabled:opacity-60">
        {pending ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
