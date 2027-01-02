import "server-only";
import { currentAccount } from "./account";
import { db } from "./db";

/** Carts belong to accounts, so signed-out visitors have none. */
export async function readCart(): Promise<string[]> {
  const account = await currentAccount();
  return account ? db().getCart(account.id) : [];
}
