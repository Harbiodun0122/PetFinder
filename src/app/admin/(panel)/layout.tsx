import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/actions/admin";
import { AdminNav } from "@/components/AdminNav";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const counts = await db().unseenCounts();
  const link = "rounded-lg px-3 py-2 hover:bg-cream/10";
  return (
    <div className="min-h-screen">
      <div className="bg-pine text-cream">
        <nav aria-label="Admin" className="wrap flex flex-wrap items-center gap-1 py-3 text-sm font-semibold">
          <span className="mr-4 font-display text-lg">Store admin</span>
          <AdminNav initial={counts} />
          <Link href="/" className={`${link} ml-auto`}>View shop</Link>
          <form action={logout}><button className={link}>Sign out</button></form>
        </nav>
      </div>
      <div className="wrap py-8">{children}</div>
    </div>
  );
}
