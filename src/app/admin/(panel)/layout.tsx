import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/actions/admin";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const link = "rounded-lg px-3 py-2 hover:bg-cream/10";
  return (
    <div className="min-h-screen">
      <div className="bg-pine text-cream">
        <nav aria-label="Admin" className="wrap flex flex-wrap items-center gap-1 py-3 text-sm font-semibold">
          <span className="mr-4 font-display text-lg">Store admin</span>
          {[["/admin", "Overview"], ["/admin/pets", "Pets"], ["/admin/orders", "Orders"], ["/admin/categories", "Categories"], ["/admin/messages", "Messages"]].map(([h, l]) => <Link key={h} href={h} className={link}>{l}</Link>)}
          <Link href="/" className={`${link} ml-auto`}>View shop</Link>
          <form action={logout}><button className={link}>Sign out</button></form>
        </nav>
      </div>
      <div className="wrap py-8">{children}</div>
    </div>
  );
}
