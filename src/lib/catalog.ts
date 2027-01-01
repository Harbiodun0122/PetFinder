import "server-only";
import { cache } from "react";
import { availabilityOf } from "./availability";
import { db } from "./db";
import type { Breed, Category, Pet, PetView } from "./types";

export function toView(p: Pet, categories: Category[], breeds: Breed[]): PetView {
  const c = categories.find((x) => x.id === p.categoryId);
  return { ...p, categoryName: c?.name ?? "", categorySlug: c?.slug ?? "", breedName: breeds.find((b) => b.id === p.breedId)?.name ?? "", availability: availabilityOf(p) };
}
export const getCategories = cache(() => db().listCategories());
export const getBreeds = cache(() => db().listBreeds());

export const getAllPets = cache(async () => {
  const [pets, categories, breeds] = await Promise.all([db().listPets(), getCategories(), getBreeds()]);
  return pets.map((p) => toView(p, categories, breeds));
});
/** What customers may see: published listings only, without hold bookkeeping. */
export const getPublicPets = cache(async () =>
  (await getAllPets()).filter((p) => p.publishState === "published").map((p) => ({ ...p, reservedOrderId: null })),
);
