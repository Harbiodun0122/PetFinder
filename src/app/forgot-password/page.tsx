import type { Metadata } from "next";
import Link from "next/link";
import { ForgotForm } from "@/components/ResetForms";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

export default function Forgot() {
  return (
    <div className="mx-auto max-w-md px-5 py-14">
      <h1 className="h2">Forgot your password?</h1>
      <p className="mt-2 text-muted">Enter your account email and we'll send you a link to choose a new one.</p>
      <ForgotForm />
      <p className="mt-4 text-center text-sm"><Link href="/login" className="font-semibold text-forest underline">Back to sign in</Link></p>
    </div>
  );
}
