"use server";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { readCart } from "@/lib/cart";
import { getPublicPets } from "@/lib/catalog";
import { db } from "@/lib/db";

async function cartId() {
  const jar = await cookies();
  let id = jar.get("pf_cart")?.value;
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) {
    id = randomUUID();
    jar.set("pf_cart", id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  }
  return id;
}

/** A pet is one animal, so the cart is a set: no quantities. */
export async function addToCart(petId: string): Promise<{ ids: string[]; error?: string }> {
  const current = await readCart();
  const pet = (await getPublicPets()).find((p) => p.id === petId);
  if (!pet || pet.availability !== "available") return { ids: current, error: "This pet is no longer available." };
  if (current.includes(petId)) return { ids: current };
  if (current.length >= 10) return { ids: current, error: "Your cart is full. Contact us for larger orders." };
  const ids = [...current, petId];
  await db().setCart(await cartId(), ids);
  return { ids };
}

export async function removeFromCart(petId: string): Promise<{ ids: string[] }> {
  const ids = (await readCart()).filter((x) => x !== petId);
  await db().setCart(await cartId(), ids);
  return { ids };
}
