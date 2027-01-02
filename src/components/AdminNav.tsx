"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Counts = { orders: number; messages: number };
const LINKS = [["/admin", "Overview"], ["/admin/pets", "Pets"], ["/admin/orders", "Orders"], ["/admin/categories", "Categories"], ["/admin/messages", "Messages"]] as const;
export const SEEN_EVENT = "pf-admin-seen";

/** Badges for unopened orders and messages, checked every 20 seconds. */
export function AdminNav({ initial }: { initial: Counts }) {
  const [counts, setCounts] = useState(initial);
  const path = usePathname();
  const router = useRouter();
  const last = useRef(initial);

  useEffect(() => {
    let stopped = false;
    async function check() {
      try {
        const res = await fetch("/api/admin/counts", { cache: "no-store" });
        if (!res.ok || stopped) return;
        const next: Counts = await res.json();
        const arrived = next.orders > last.current.orders || next.messages > last.current.messages;
        last.current = next;
        setCounts(next);
        // Bring lists and totals up to date, but never while a form may be half-filled.
        if (arrived && ["/admin", "/admin/orders", "/admin/messages"].includes(window.location.pathname)) router.refresh();
      } catch { /* offline: try again next time */ }
    }
    check();
    const timer = setInterval(check, 20_000);
    window.addEventListener(SEEN_EVENT, check);
    return () => { stopped = true; clearInterval(timer); window.removeEventListener(SEEN_EVENT, check); };
  }, [path, router]);

  const total = counts.orders + counts.messages;
  useEffect(() => { document.title = `${total ? `(${total}) ` : ""}Store admin`; }, [total, path]);

  return LINKS.map(([href, label]) => {
    const n = href === "/admin/orders" ? counts.orders : href === "/admin/messages" ? counts.messages : 0;
    return (
      <Link key={href} href={href} className="flex items-center gap-1.5 rounded-lg px-3 py-2 hover:bg-cream/10">
        {label}
        {n > 0 && <span data-testid={`badge-${label.toLowerCase()}`} className="grid h-5 min-w-5 place-items-center rounded-full bg-apricot px-1 text-xs font-bold text-pine">{n}<span className="sr-only"> new</span></span>}
      </Link>
    );
  });
}
