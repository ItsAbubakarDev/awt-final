import Link from "next/link";
import type { Metadata } from "next";
import AuthShell from "@/components/AuthShell";
import RegisterForm from "./RegisterForm";

export const metadata: Metadata = {
  title: "Create a student account",
  description: "Sign up with your COMSATS registration number to borrow lab equipment.",
  alternates: { canonical: "/register" },
};

// SSG shell; the form is a Client Component that posts to our /api/register Route Handler.
export const dynamic = "force-static";

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create a student account"
      intro="Use your COMSATS registration number so lab staff can match loans to you. Staff accounts are created by the lab office."
      aside={
        <p className="mt-8 text-[15px]">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-link underline underline-offset-2">Log in</Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
