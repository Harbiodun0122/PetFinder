import { BadgeCheck, HeartHandshake, Headset, HeartPulse, ScrollText } from "lucide-react";
import Link from "next/link";
import { PetCard, petGrid } from "@/components/PetCard";
import { PetImage } from "@/components/PetImage";
import { getCategories, getPublicPets } from "@/lib/catalog";
import { getConfig } from "@/lib/config";
import { photo } from "@/lib/db/seed";
import { money } from "@/lib/format";

const WHY = [
  [HeartPulse, "Healthy, well-cared-for pets", "Every listing is reviewed before it goes live, and health notes are on the pet's page for you to read."],
  [HeartHandshake, "Responsible ownership", "We ask about your home and your time, because a pet is a commitment of many years."],
  [BadgeCheck, "Help choosing", "Tell us how you live and we'll suggest animals that will suit you, including when the answer is to wait."],
  [ScrollText, "Transparent information", "Age, breed, temperament, vaccination and price are stated up front."],
  [Headset, "Support after you go home", "Call us about feeding, settling in or anything that worries you."],
] as const;

export default async function Home() {
  const [pets, categories] = await Promise.all([getPublicPets(), getCategories()]);
  const { currency, locale } = getConfig();
  const available = pets.filter((p) => p.availability === "available");
  const featured = pets.filter((p) => p.featured && p.availability !== "sold").slice(0, 6);
  const spotlight = available.find((p) => p.featured) ?? available[0];

  return (
    <>
      <section className="wrap grid items-center gap-8 py-8 md:grid-cols-[1fr_1.1fr] md:gap-12 md:py-12">
        <div>
          <h1 className="text-5xl leading-[1.02] font-extrabold text-pine lg:text-6xl">Find Your Perfect Companion</h1>
          <p className="mt-5 max-w-md text-lg text-muted">Welcome to PetFinder. Meet dogs, cats, rabbits, horses, birds and fish, each with honest details about who they are and what they need.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/shop" className="btn btn-primary">Explore Pets</Link>
            <Link href="/about" className="btn btn-ghost">Learn More</Link>
          </div>
        </div>
        <div className="relative grid h-72 grid-cols-[1.25fr_1fr] grid-rows-2 gap-3 sm:h-96 lg:h-[27rem]">
          <PetImage eager src={photo("golden")} alt="A golden retriever sitting outdoors" className="row-span-2 size-full rounded-t-[999px] rounded-b-2xl" />
          <PetImage eager src={photo("british")} alt="A British Shorthair cat" className="size-full rounded-2xl" />
          <PetImage eager src={photo("dwarf")} alt="A Netherland Dwarf rabbit" className="size-full rounded-2xl" />
          {spotlight && (
            <Link href={`/pets/${spotlight.slug}`} className="tag absolute bottom-4 -left-2 !py-2.5 !pr-4 !pl-7 shadow-lg">
              Meet {spotlight.name}, {money(spotlight.price, currency, locale)}
            </Link>
          )}
        </div>
      </section>

      <section aria-labelledby="explore" className="wrap pt-14">
        <h2 id="explore" className="h2">Explore Our Pets</h2>
        <ul className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
          {categories.map((c) => (
            <li key={c.id}>
              <Link href={`/shop?category=${c.slug}`} className="card group flex h-full flex-col overflow-hidden transition-colors hover:border-forest/50">
                <PetImage src={c.image} alt={c.name} className="aspect-[3/2] w-full" />
                <span className="flex flex-1 flex-col gap-1 p-4 sm:p-5">
                  <span className="font-display text-xl font-bold text-pine">{c.name}</span>
                  <span className="text-sm text-muted">{c.description}</span>
                  <span className="mt-auto pt-2 text-sm font-semibold text-amber group-hover:underline">Browse {c.name.toLowerCase()}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="featured" className="wrap pt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="featured" className="h2">Meet Our Featured Pets</h2>
          <Link href="/shop" className="font-semibold text-forest underline underline-offset-4">See all pets</Link>
        </div>
        {featured.length ? (
          <div className={`mt-8 ${petGrid}`}>{featured.map((p) => <PetCard key={p.id} pet={p} currency={currency} locale={locale} />)}</div>
        ) : <p className="card mt-8 p-8 text-muted">No featured pets right now. <Link href="/shop" className="font-semibold text-forest underline">Browse everything</Link>.</p>}
      </section>

      <section aria-labelledby="why" className="mt-20 bg-moss py-16">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_2fr]">
          <h2 id="why" className="h2">Why Choose Us?</h2>
          <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {WHY.map(([Icon, title, body]) => (
              <li key={title} className="flex gap-4">
                <Icon aria-hidden className="mt-1 size-6 shrink-0 text-amber" />
                <div><h3 className="text-lg font-bold text-pine">{title}</h3><p className="mt-1 text-sm text-muted">{body}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap pt-20">
        <div className="rounded-3xl bg-forest px-6 py-12 text-center text-cream sm:py-16">
          <h2 className="text-3xl font-bold sm:text-4xl">Your companion may already be waiting</h2>
          <p className="mx-auto mt-3 max-w-lg text-cream/85">Browse the pets we have today, or tell us what you're looking for and we'll help you decide.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/shop" className="btn btn-accent">Find your pet</Link>
            <Link href="/contact" className="btn border border-cream/40 hover:bg-cream/10">Talk to us</Link>
          </div>
        </div>
      </section>
    </>
  );
}
