import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/AccountForm";
import { currentAccount } from "@/lib/account";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Create your account", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; add?: string }> }) {
  const { next, add } = await searchParams;
  if (await currentAccount()) redirect(safeNext(next));
  return <AccountForm mode="signup" next={safeNext(next)} add={add ?? ""} />;
}
