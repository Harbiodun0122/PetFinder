import "server-only";
import { cookies } from "next/headers";
import { db } from "./db";

export async function readCart(): Promise<string[]> {
  const id = (await cookies()).get("pf_cart")?.value;
  return id && /^[0-9a-f-]{36}$/.test(id) ? db().getCart(id) : [];
}
