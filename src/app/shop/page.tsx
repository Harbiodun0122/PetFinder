import type { Metadata } from "next";
import Link from "next/link";
import { PetCard } from "@/components/PetCard";
import { ShopFilters } from "@/components/ShopFilters";
import { getBreeds, getCategories, getPublicPets } from "@/lib/catalog";
import { getConfig } from "@/lib/config";
import { filterPets, type Filters } from "@/lib/filter";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const flat = (o: Record<string, string | string[] | undefined>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) as Filters;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { category } = flat(await searchParams);
  const found = (await getCategories()).find((c) => c.slug === category);
  return { title: found ? `${found.name} for sale` : "Shop Pets", description: found?.description, alternates: { canonical: found ? `/shop?category=${found.slug}` : "/shop" } };
}

export default async function Shop({ searchParams }: Props) {
  const [params, pets, categories, breeds] = await Promise.all([searchParams, getPublicPets(), getCategories(), getBreeds()]);
  const results = filterPets(pets, flat(params));
  const { currency, locale } = getConfig();
  return (
    <ShopFilters categories={categories} breeds={breeds} count={results.length}>
      {results.length ? (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{results.map((p) => <PetCard key={p.id} pet={p} currency={currency} locale={locale} />)}</div>
      ) : (
        <div className="card p-10 text-center">
          <h2 className="text-2xl font-bold text-pine">No pets match these filters</h2>
          <p className="mt-2 text-muted">Remove a filter, or <Link href="/contact" className="font-semibold text-forest underline">tell us what you're looking for</Link>.</p>
          <Link href="/shop" className="btn btn-primary mt-5">Show all pets</Link>
        </div>
      )}
    </ShopFilters>
  );
}
