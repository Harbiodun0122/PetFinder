"use client";
import { LogOut, Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { signOutCustomer } from "@/actions/account";
import { useCart } from "./Cart";
import { Logo } from "./Logo";

const LINKS = [["/", "Home"], ["/shop", "Shop Pets"], ["/about", "About Us"], ["/contact", "Contact"]] as const;

export function Header({ name, user }: { name: string; user: string | null }) {
  const path = usePathname();
  const router = useRouter();
  const { ids } = useCart();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  useEffect(() => { setMenu(false); setSearch(false); }, [path]);
  if (path.startsWith("/admin")) return null;

  const links = LINKS.map(([href, label]) => (
    <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
      className="rounded-lg px-3 py-2 font-medium text-ink hover:bg-moss aria-[current=page]:font-bold aria-[current=page]:text-forest">{label}</Link>
  ));
  const icon = "relative grid size-11 place-items-center rounded-full text-pine hover:bg-moss";
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-cream/95 backdrop-blur" onKeyDown={(e) => { if (e.key === "Escape") { setMenu(false); setSearch(false); } }}>
      <div className="wrap flex h-18 items-center gap-2">
        <Link href="/" className="mr-auto" aria-label={`${name} home`}><Logo name={name} /></Link>
        <nav aria-label="Main" className="mr-auto hidden gap-1 text-[0.9375rem] md:flex">{links}</nav>
        <button type="button" className={icon} aria-label="Search pets" aria-expanded={search} onClick={() => { setSearch(!search); setMenu(false); }}><Search aria-hidden className="size-5" /></button>
        <Link href="/cart" className={icon} aria-label={`Cart, ${ids.length} ${ids.length === 1 ? "pet" : "pets"}`}>
          <ShoppingBag aria-hidden className="size-5" />
          {ids.length > 0 && <span data-testid="cart-count" className="absolute top-1 right-0.5 grid size-5 place-items-center rounded-full bg-amber text-[0.6875rem] font-bold text-white">{ids.length}</span>}
        </Link>
        {user ? (
          <form action={signOutCustomer} className="hidden md:block">
            <button className={icon} aria-label={`Sign out ${user}`} title={`Signed in as ${user}. Sign out`}><LogOut aria-hidden className="size-5" /></button>
          </form>
        ) : <Link href="/login" className={`${icon} !hidden md:!grid`} aria-label="Sign in" title="Sign in"><UserRound aria-hidden className="size-5" /></Link>}
        <Link href="/shop" className="btn btn-accent btn-sm hidden sm:inline-flex">Shop Now</Link>
        <button type="button" className={`${icon} md:hidden`} aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => { setMenu(!menu); setSearch(false); }}>
          {menu ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </div>
      {search && (
        <form role="search" className="wrap flex gap-2 pb-4" onSubmit={(e) => {
          e.preventDefault();
          const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
          setSearch(false);
          router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
        }}>
          <input name="q" autoFocus className="field" placeholder="Search by name, breed or species" aria-label="Search by name, breed or species" />
          <button className="btn btn-primary">Search</button>
        </form>
      )}
      {menu && (
        <nav aria-label="Mobile" className="wrap flex flex-col gap-1 pb-5 md:hidden">
          {links}
          {user
            ? <form action={signOutCustomer}><button className="w-full rounded-lg px-3 py-2 text-left font-medium hover:bg-moss">Sign out ({user})</button></form>
            : <Link href="/login" className="rounded-lg px-3 py-2 font-medium hover:bg-moss">Sign in or create account</Link>}
          <Link href="/shop" className="btn btn-accent mt-2">Shop Now</Link>
        </nav>
      )}
    </header>
  );
}
