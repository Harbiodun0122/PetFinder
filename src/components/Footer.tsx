import { Facebook, Instagram, Twitter } from "./SocialIcons";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import type { StoreConfig } from "@/lib/config";
import type { Category } from "@/lib/types";
import { HideOnAdmin } from "./HideOnAdmin";
import { Logo } from "./Logo";

export function Footer({ config: c, categories }: { config: StoreConfig; categories: Category[] }) {
  const a = "inline-block py-1 text-cream/80 hover:text-apricot";
  const h = "mb-3 font-display text-lg font-semibold text-cream";
  return (
    <HideOnAdmin>
      <footer className="mt-24 bg-pine text-sm text-cream/80">
        <div className="wrap grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.4fr]">
          <div>
            <Logo name={c.name} light />
            <p className="mt-4 max-w-xs">We raise and care for our pets ourselves, tell you what we know about each one, and help you choose the right companion.</p>
            <div className="mt-4 flex gap-2">
              {[[c.social.instagram, "Instagram", Instagram], [c.social.facebook, "Facebook", Facebook], [c.social.x, "X", Twitter]].map(([href, label, Icon]) => (
                <a key={label as string} href={href as string} aria-label={label as string} target="_blank" rel="noreferrer" className="grid size-10 place-items-center rounded-full border border-cream/25 hover:border-apricot hover:text-apricot">
                  <Icon />
                </a>
              ))}
            </div>
          </div>
          <nav aria-label="Footer">
            <h2 className={h}>Explore</h2>
            <ul>{[["/", "Home"], ["/shop", "Shop Pets"], ["/about", "About Us"], ["/contact", "Contact"], ["/cart", "Your cart"]].map(([href, l]) => <li key={href}><Link className={a} href={href}>{l}</Link></li>)}</ul>
          </nav>
          <nav aria-label="Pet categories">
            <h2 className={h}>Pets</h2>
            <ul>{categories.map((cat) => <li key={cat.id}><Link className={a} href={`/shop?category=${cat.slug}`}>{cat.name}</Link></li>)}</ul>
          </nav>
          <address className="not-italic">
            <h2 className={h}>Visit or call</h2>
            <ul className="space-y-2">
              <li className="flex gap-2"><MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />{c.address}</li>
              <li className="flex gap-2"><Phone aria-hidden className="mt-0.5 size-4 shrink-0" /><a href={`tel:${c.phone.replace(/\s/g, "")}`}>{c.phone}</a></li>
              <li className="flex gap-2"><Mail aria-hidden className="mt-0.5 size-4 shrink-0" /><a href={`mailto:${c.email}`}>{c.email}</a></li>
              <li className="flex gap-2"><Clock aria-hidden className="mt-0.5 size-4 shrink-0" />{c.hours}</li>
            </ul>
          </address>
        </div>
        <div className="wrap flex flex-wrap justify-between gap-3 border-t border-cream/15 py-5 text-cream/70">
          <p>© {new Date().getFullYear()} {c.name}. All rights reserved.</p>
          <div className="flex gap-5">
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms and Conditions</Link>
            <Link href="/credits">Photo credits</Link>
          </div>
        </div>
      </footer>
    </HideOnAdmin>
  );
}
