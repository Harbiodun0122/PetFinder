import type { Metadata } from "next";
import Link from "next/link";
import { NewPasswordForm } from "@/components/ResetForms";
import { accountForReset } from "@/lib/account";

// no-referrer keeps the token out of other sites' logs.
export const metadata: Metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" };

export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const token = (await searchParams).token ?? "";
  const valid = !!(await accountForReset(token));
  return (
    <div className="mx-auto max-w-md px-5 py-14">
      <h1 className="h2">{valid ? "Choose a new password" : "This link doesn't work"}</h1>
      {valid ? <NewPasswordForm token={token} /> : (
        <>
          <p className="mt-2 text-muted">It has expired or was already used.</p>
          <Link href="/forgot-password" className="btn btn-primary mt-6">Get a new link</Link>
        </>
      )}
    </div>
  );
}
