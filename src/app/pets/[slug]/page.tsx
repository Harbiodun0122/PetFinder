import { MapPin, MessageCircle, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCart } from "@/components/Cart";
import { Gallery } from "@/components/Gallery";
import { badgeStyle, PetCard, petGrid } from "@/components/PetCard";
import { getPublicPets } from "@/lib/catalog";
import { getConfig } from "@/lib/config";
import { ageLabel, availabilityLabel, genderLabel, money } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };
const find = async (slug: string) => (await getPublicPets()).find((p) => p.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find((await params).slug);
  if (!p) return { title: "Pet not found" };
  return {
    title: `${p.name}, ${p.breedName}`, description: p.description.slice(0, 160),
    alternates: { canonical: `/pets/${p.slug}` }, openGraph: { images: p.images.slice(0, 1) },
  };
}

export default async function PetPage({ params }: Props) {
  const pet = await find((await params).slug);
  if (!pet) notFound();
  const { currency, locale } = getConfig();
  const related = (await getPublicPets()).filter((p) => p.categoryId === pet.categoryId && p.id !== pet.id && p.availability === "available").slice(0, 3);
  const facts = [["Category", pet.categoryName], ["Breed or species", pet.breedName], ["Age", ageLabel(pet.birthDate)], ["Gender", genderLabel[pet.gender]], ["Location", pet.location]];
  const sections = [["About", pet.description], ["Temperament and personality", pet.temperament], ["Health", pet.health], ["Vaccination", pet.vaccination], ["Feeding and care", pet.care], ["Good to know", pet.notes]].filter(([, body]) => body);

  return (
    <div className="wrap py-8">
      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-muted">
        <Link href="/shop" className="underline">Shop Pets</Link> / <Link href={`/shop?category=${pet.categorySlug}`} className="underline">{pet.categoryName}</Link> / <span>{pet.name}</span>
      </nav>
      <div className="grid items-start gap-8 lg:grid-cols-[1.2fr_1fr]">
        <Gallery images={pet.images} name={pet.name} />
        <div className="card p-6 sm:p-8">
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${badgeStyle[pet.availability]}`}>{availabilityLabel[pet.availability]}</span>
          <h1 className="h1 mt-4">{pet.name}</h1>
          <p className="mt-1 text-lg text-muted">{pet.breedName}</p>
          <p className="mt-4"><span className="tag !text-xl">{money(pet.price, currency, locale)}</span></p>
          <dl className="mt-6 divide-y divide-line border-y border-line text-sm">
            {facts.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="text-muted">{k}</dt><dd className="flex items-center gap-1 text-right font-semibold">{k === "Location" && <MapPin aria-hidden className="size-4" />}{v}</dd></div>)}
          </dl>
          <div className="mt-6 flex flex-col gap-3">
            <AddToCart petId={pet.id} name={pet.name} available={pet.availability === "available"} />
            {pet.availability === "reserved" && <p className="notice">Someone is completing payment for {pet.name}. Check back in half an hour.</p>}
            {pet.availability === "sold" && <p className="notice">{pet.name} has found a home. <Link className="underline" href={`/shop?category=${pet.categorySlug}&availability=available`}>See other {pet.categoryName.toLowerCase()}</Link>.</p>}
            <Link href={`/contact?pet=${pet.slug}`} className="btn btn-ghost"><MessageCircle aria-hidden className="size-4" />Contact Us About This Pet</Link>
          </div>
        </div>
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-7">
          {sections.map(([title, body]) => <section key={title}><h2 className="text-xl font-bold text-pine">{title}</h2><p className="mt-1.5 max-w-prose leading-relaxed whitespace-pre-line">{body}</p></section>)}
        </div>
        <aside className="h-fit rounded-2xl bg-moss p-6">
          <h2 className="flex items-center gap-2 text-xl font-bold text-pine"><ShieldCheck aria-hidden className="size-5" />Before you buy</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
            <li>Plan for the animal's whole life, which can be many years.</li>
            <li>Budget for food, housing and veterinary care, not only the price.</li>
            <li>Check that your home, landlord and local rules allow this animal.</li>
            <li>Never release a pet into the wild. Talk to us if you can no longer care for one.</li>
          </ul>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-16"><h2 className="h2">More {pet.categoryName.toLowerCase()}</h2>
          <div className={`mt-6 ${petGrid}`}>{related.map((p) => <PetCard key={p.id} pet={p} currency={currency} locale={locale} />)}</div>
        </section>
      )}
    </div>
  );
}
