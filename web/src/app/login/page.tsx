import Link from "next/link";
import type { Metadata } from "next";
import AuthShell from "@/components/AuthShell";
import LoginForm from "./LoginForm";

// SSG: a static page; the form is a Client Component that signs in through NextAuth.
export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to CUI Lab Loans to request lab equipment and track your loans.",
  alternates: { canonical: "/login" },
};

export default function LoginPage() {
  return (
    <AuthShell
      title="Log in"
      intro="Students request and track loans. Lab staff confirm requests and manage the inventory."
      aside={
        <p className="mt-8 text-[15px]">
          New student?{" "}
          <Link href="/register" className="font-medium text-link underline underline-offset-2">Create an account</Link>
        </p>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
