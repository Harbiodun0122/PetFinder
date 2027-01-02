"use server";
import { currentAccount } from "@/lib/account";
import { addPetToCart } from "@/lib/add-to-cart";
import { readCart } from "@/lib/cart";
import { db } from "@/lib/db";

export async function addToCart(petId: string): Promise<{ ids: string[]; error?: string; signIn?: boolean }> {
  const account = await currentAccount();
  // Checked here on the server, not only by the button.
  if (!account) return { ids: [], signIn: true, error: "Sign in to add pets to your cart." };
  return addPetToCart(account.id, petId);
}

export async function removeFromCart(petId: string): Promise<{ ids: string[] }> {
  const account = await currentAccount();
  if (!account) return { ids: [] };
  const ids = (await readCart()).filter((x) => x !== petId);
  await db().setCart(account.id, ids);
  return { ids };
}
