import { Suspense } from "react";
import type { Metadata } from "next";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-sm space-y-6 py-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Log in</h1>
        <p className="text-ink/60">Use your campus account.</p>
      </div>
      <Suspense>
        <LoginForm />
      </Suspense>
      <p className="text-sm text-ink/50">Test users: student1 / pass1234 · staff1 / pass1234</p>
    </div>
  );
}
