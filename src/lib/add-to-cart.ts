import "server-only";
import { getPublicPets } from "./catalog";
import { db } from "./db";

/** A pet is one animal, so the cart is a set: no quantities. Callers must check who the user is. */
export async function addPetToCart(accountId: string, petId: string): Promise<{ ids: string[]; error?: string }> {
  const current = await db().getCart(accountId);
  const pet = (await getPublicPets()).find((p) => p.id === petId);
  if (!pet || pet.availability !== "available") return { ids: current, error: "This pet is no longer available." };
  if (current.includes(petId)) return { ids: current };
  if (current.length >= 10) return { ids: current, error: "Your cart is full. Contact us for larger orders." };
  const ids = [...current, petId];
  await db().setCart(accountId, ids);
  return { ids };
}
