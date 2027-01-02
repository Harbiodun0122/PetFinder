"use server";
import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/account";
import { readCart } from "@/lib/cart";
import { db } from "@/lib/db";
import { checkoutSchema, OrderError, orderPath, placeOrder, startPayment } from "@/lib/orders";
import { allow } from "@/lib/ratelimit";

export interface FormState { errors?: Record<string, string>; message?: string; values?: Record<string, string>; ok?: boolean }

export async function checkout(_: FormState, form: FormData): Promise<FormState> {
  const values = Object.fromEntries([...form].filter(([k]) => !k.startsWith("$")).map(([k, v]) => [k, String(v)]));
  const parsed = checkoutSchema.safeParse(values);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { errors, values, message: "Check the highlighted fields." };
  }
  if (!(await allow("checkout", 8, 10))) return { values, message: "Too many attempts. Wait a few minutes and try again." };
  const account = await currentAccount();
  if (!account) redirect("/login?next=/checkout");
  let destination: string;
  try {
    const order = await placeOrder(parsed.data, await readCart());
    // The order now exists and holds the pets, so the cart can be emptied.
    await db().setCart(account.id, []);
    try {
      destination = (await startPayment(order)) ?? orderPath(order);
    } catch (e) {
      console.error("Payment start failed", order.reference, e);
      destination = `${orderPath(order)}&problem=1`;
    }
  } catch (e) {
    if (e instanceof OrderError) return { values, message: e.message };
    console.error("Checkout failed", e);
    return { values, message: "We couldn't place your order. Your cart is safe, so please try again." };
  }
  redirect(destination);
}

export async function retryPayment(reference: string, key: string) {
  const order = await db().getOrder({ reference });
  if (!order || order.accessToken !== key) redirect("/");
  let destination: string;
  try {
    destination = (await allow("retry", 8, 10)) ? (await startPayment(order)) ?? orderPath(order) : `${orderPath(order)}&problem=1`;
  } catch (e) {
    console.error("Payment retry failed", reference, e);
    destination = `${orderPath(order)}&problem=${e instanceof OrderError ? "gone" : "1"}`;
  }
  redirect(destination);
}
