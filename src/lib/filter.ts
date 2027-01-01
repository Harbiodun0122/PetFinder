import { ageInMonths } from "./format";
import type { PetView } from "./types";

export const AGE_BANDS = [
  { value: "0-5", label: "Under 6 months", min: 0, max: 5 },
  { value: "6-11", label: "6 to 11 months", min: 6, max: 11 },
  { value: "12-35", label: "1 to 2 years", min: 12, max: 35 },
  { value: "36+", label: "3 years and over", min: 36, max: Infinity },
] as const;

export interface Filters { q?: string; category?: string; breed?: string; min?: string; max?: string; age?: string; gender?: string; availability?: string; sort?: string }

export function filterPets(pets: PetView[], f: Filters, now = new Date()): PetView[] {
  const words = (f.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const band = AGE_BANDS.find((b) => b.value === f.age);
  const min = f.min && Number.isFinite(+f.min) ? +f.min * 100 : 0;
  const max = f.max && Number.isFinite(+f.max) ? +f.max * 100 : Infinity;
  const out = pets.filter((p) => {
    const text = `${p.name} ${p.breedName} ${p.categoryName}`.toLowerCase();
    const months = ageInMonths(p.birthDate, now);
    return words.every((w) => text.includes(w))
      && (!f.category || p.categorySlug === f.category)
      && (!f.breed || p.breedId === f.breed)
      && p.price >= min && p.price <= max
      && (!band || (months >= band.min && months <= band.max))
      && (!f.gender || p.gender === f.gender)
      && (!f.availability || p.availability === f.availability);
  });
  const newest = (a: PetView, b: PetView) => b.createdAt.localeCompare(a.createdAt);
  return out.sort(f.sort === "price-asc" ? (a, b) => a.price - b.price : f.sort === "price-desc" ? (a, b) => b.price - a.price : newest);
}
