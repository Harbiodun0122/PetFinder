"use client";
import { Search, SlidersHorizontal } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { AGE_BANDS } from "@/lib/filter";
import type { Breed, Category } from "@/lib/types";

/** Filters live in the URL, so back, refresh, sharing and category changes all keep them. */
export function ShopFilters({ categories, breeds, children, count }: { categories: Category[]; breeds: Breed[]; children: React.ReactNode; count: number }) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const get = (k: string) => params.get(k) ?? "";
  const category = categories.find((c) => c.slug === get("category"));

  const [q, setQ] = useState(get("q"));
  const urlQ = get("q");
  useEffect(() => { setQ(urlQ); }, [urlQ]);

  function set(changes: Record<string, string>) {
    const next = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(changes)) if (v) next.set(k, v); else next.delete(k);
    start(() => router.replace(`/shop${next.size ? `?${next}` : ""}`, { scroll: false }));
  }
  useEffect(() => {
    if (q.trim() === urlQ) return;
    const t = setTimeout(() => set({ q: q.trim() }), 300);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  // A breed belongs to one category, so it is the only filter dropped on switch.
  const pickCategory = (slug: string) => set({ category: slug, breed: "" });
  const chip = (active: boolean) => `min-h-10 rounded-full border px-4 text-sm font-semibold transition-colors ${active ? "border-forest bg-forest text-cream" : "border-line bg-paper text-ink hover:border-forest/50"}`;
  const select = (name: string, label: string, options: [string, string][], any: string) => (
    <label className="block"><span className="label">{label}</span>
      <select className="field" value={get(name)} onChange={(e) => set({ [name]: e.target.value })}>
        <option value="">{any}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
  const breedOptions: [string, string][] = breeds.filter((b) => !category || b.categoryId === category.id)
    .map((b) => [b.id, category ? b.name : `${b.name} (${categories.find((c) => c.id === b.categoryId)?.name})`]);
  const price = (name: "min" | "max", label: string) => (
    <label className="block"><span className="label">{label}</span>
      <input key={get(name)} className="field" type="number" min="0" inputMode="numeric" defaultValue={get(name)} placeholder="₦"
        onBlur={(e) => e.target.value !== get(name) && set({ [name]: e.target.value })}
        onKeyDown={(e) => e.key === "Enter" && set({ [name]: e.currentTarget.value })} />
    </label>
  );

  return (
    <div className="wrap py-10">
      <h1 className="h1">{category ? category.name : "Shop Pets"}</h1>
      <p className="mt-2 text-muted">{category?.description ?? "Every pet is an individual. When one finds a home, their listing shows as sold."}</p>

      <div className="relative mt-6">
        <Search aria-hidden className="pointer-events-none absolute top-3 left-3.5 size-5 text-muted" />
        <input type="search" className="field !pl-11" placeholder="Search by name, breed or species" aria-label="Search by name, breed or species" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Category">
        <button type="button" className={chip(!category)} aria-pressed={!category} onClick={() => pickCategory("")}>All pets</button>
        {categories.map((c) => <button type="button" key={c.id} className={chip(category?.id === c.id)} aria-pressed={category?.id === c.id} onClick={() => pickCategory(c.slug)}>{c.name}</button>)}
      </div>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[15rem_1fr]">
        <div>
          <button type="button" className="btn btn-ghost w-full lg:hidden" aria-expanded={open} onClick={() => setOpen(!open)}><SlidersHorizontal aria-hidden className="size-4" />{open ? "Hide filters" : "Filters"}</button>
          <aside aria-label="Filters" className={`card mt-3 space-y-4 p-5 lg:mt-0 lg:block ${open ? "" : "hidden"}`}>
            {select("breed", "Breed or species", breedOptions, "All breeds")}
            <div className="grid grid-cols-2 gap-2">{price("min", "Min price")}{price("max", "Max price")}</div>
            {select("age", "Age", AGE_BANDS.map((b) => [b.value, b.label]), "Any age")}
            {select("gender", "Gender", [["male", "Male"], ["female", "Female"], ["unknown", "Not sexed"]], "Any gender")}
            {select("availability", "Availability", [["available", "Available"], ["reserved", "On hold"], ["sold", "Sold"]], "Any")}
            <button type="button" className="w-full text-sm font-semibold text-amber underline" onClick={() => { setQ(""); start(() => router.replace("/shop", { scroll: false })); }}>Clear everything</button>
          </aside>
        </div>
        <section aria-label="Results" aria-busy={pending}>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="text-sm text-muted">{pending ? "Updating…" : `${count} ${count === 1 ? "pet" : "pets"}`}</p>
            <label className="flex items-center gap-2 text-sm font-semibold text-bark">Sort by
              <select className="field !w-auto" value={get("sort")} onChange={(e) => set({ sort: e.target.value })}>
                <option value="">Newest</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option>
              </select>
            </label>
          </div>
          <div className={pending ? "opacity-60 transition-opacity" : "transition-opacity"}>{children}</div>
        </section>
      </div>
    </div>
  );
}
