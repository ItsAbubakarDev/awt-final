"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import Field from "@/components/Field";

type Values = { name: string; username: string; email: string; regNo: string; password: string; confirm: string };
type Errors = Partial<Record<keyof Values | "form", string>>;

export function validateRegistration(v: Values): Errors {
  const e: Errors = {};
  if (v.name.trim().length < 2) e.name = "Enter your full name.";
  if (!/^[a-z0-9_.-]{3,30}$/i.test(v.username.trim())) e.username = "Use 3 to 30 letters, numbers, dots, dashes or underscores.";
  if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) e.email = "Enter a valid email address.";
  if (v.regNo.trim() && !/^[A-Z]{2}\d{2}-[A-Z]{3}-\d{3}$/i.test(v.regNo.trim())) e.regNo = "Use the format FA23-BCS-054.";
  if (v.password.length < 8) e.password = "Use at least 8 characters.";
  if (v.confirm !== v.password) e.confirm = "The two passwords do not match.";
  return e;
}

export default function RegisterForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);

  async function handleSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    const v = Object.fromEntries(["name", "username", "email", "regNo", "password", "confirm"].map((k) => [k, String(f.get(k) ?? "")])) as Values;
    const found = validateRegistration(v);
    setErrors(found);
    if (Object.keys(found).length) return;

    setPending(true);
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: v.name, username: v.username, email: v.email, regNo: v.regNo, password: v.password }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setPending(false);
      const fieldErrors: Errors = {};
      for (const d of body?.error?.details ?? []) fieldErrors[d.path as keyof Values] = d.message;
      if (body?.error?.code === "USERNAME_TAKEN") fieldErrors.username = body.error.message;
      else if (body?.error?.code === "EMAIL_TAKEN") fieldErrors.email = body.error.message;
      else if (!Object.keys(fieldErrors).length) fieldErrors.form = body?.error?.message ?? "The account could not be created. Try again.";
      return setErrors(fieldErrors);
    }
    // Account created: sign straight in with the same credentials.
    const login = await signIn("credentials", { username: v.username.trim().toLowerCase(), password: v.password, redirect: false });
    window.location.assign(login?.ok ? "/dashboard" : "/login");
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5" aria-label="Create account">
      <Field id="name" label="Full name" autoComplete="name" error={errors.name} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="username" label="Username" autoComplete="username" autoCapitalize="none" error={errors.username} />
        <Field id="regNo" label="Registration number" placeholder="FA23-BCS-054" error={errors.regNo} hint="Optional" />
      </div>
      <Field id="email" label="University email" type="email" autoComplete="email" error={errors.email} />
      <Field id="password" label="Password" type="password" autoComplete="new-password" error={errors.password} hint="At least 8 characters" />
      <Field id="confirm" label="Repeat password" type="password" autoComplete="new-password" error={errors.confirm} />
      {errors.form && (
        <p role="alert" className="rounded border border-danger/40 bg-danger-soft px-3.5 py-2.5 text-sm text-danger">{errors.form}</p>
      )}
      <button disabled={pending} className="w-full rounded bg-ink px-4 py-3 font-medium text-white hover:bg-ink/85 disabled:opacity-60">
        {pending ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
