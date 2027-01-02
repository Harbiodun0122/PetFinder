import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import { availabilityOf } from "./availability";
import { getConfig, HOLD_MINUTES } from "./config";
import { db } from "./db";
import { sendConfirmation } from "./email";
import { activeProvider, providerByName } from "./payments";
import type { Category, Order, Pet } from "./types";

const text = (label: string, min = 2, max = 120) =>
  z.string().trim().min(min, `Enter your ${label}.`).max(max, `That ${label} is too long.`);

export const checkoutSchema = z.object({
  fullName: text("full name", 3),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address, like name@example.com.")),
  phone: z.string().trim().regex(/^\+?[\d\s()-]{10,18}$/, "Enter a valid phone number, like 0803 123 4567."),
  method: z.enum(["delivery", "collection"], { error: "Choose delivery or collection." }),
  address: z.string().trim().max(200).default(""),
  city: z.string().trim().max(80).default(""),
  state: z.string().trim().max(80).default(""),
  instructions: z.string().trim().max(600, "Keep instructions under 600 characters.").default(""),
  agree: z.literal("on", { error: "Please confirm you can care for the pet and accept the terms." }),
}).superRefine((v, ctx) => {
  if (v.method !== "delivery") return;
  for (const [field, msg] of [["address", "Enter the delivery address."], ["city", "Enter the city."], ["state", "Choose the state."]] as const) {
    if (v[field].length < 2) ctx.addIssue({ code: "custom", path: [field], message: msg });
  }
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

/** One trip covers the whole order, so the largest category fee applies. */
export function deliveryFeeFor(pets: Pet[], categories: Category[]) {
  return Math.max(0, ...pets.map((p) => categories.find((c) => c.id === p.categoryId)?.deliveryFee ?? 0));
}
const holdUntil = () => new Date(Date.now() + HOLD_MINUTES * 60_000).toISOString();

export class OrderError extends Error {}

/** Prices and fees come from the database, never from the browser. */
export async function placeOrder(input: CheckoutInput, petIds: string[]): Promise<Order> {
  const config = getConfig();
  if (input.method === "delivery" ? !config.delivery : !config.collection) throw new OrderError("That delivery option isn't available.");
  const [all, categories, breeds] = await Promise.all([db().listPets(), db().listCategories(), db().listBreeds()]);
  const ids = [...new Set(petIds)];
  const pets = ids.map((id) => all.find((p) => p.id === id));
  if (!ids.length) throw new OrderError("Your cart is empty.");
  if (pets.some((p) => !p || p.publishState !== "published" || availabilityOf(p) !== "available")) {
    throw new OrderError("A pet in your cart is no longer available. Go back to your cart and remove it.");
  }
  const chosen = pets as Pet[];
  const subtotal = chosen.reduce((sum, p) => sum + p.price, 0);
  const deliveryFee = input.method === "delivery" ? deliveryFeeFor(chosen, categories) : 0;
  const { fullName, email, phone, address, city, state, instructions, method } = input;
  const at = new Date().toISOString();
  const order: Order = {
    id: randomUUID(), reference: `PF-${randomBytes(5).toString("hex").toUpperCase()}`, accessToken: randomBytes(24).toString("base64url"),
    customer: { fullName, email, phone, address, city, state }, instructions, method,
    items: chosen.map((p) => ({ petId: p.id, name: p.name, breed: breeds.find((b) => b.id === p.breedId)?.name ?? "", price: p.price, image: p.images[0] ?? "" })),
    subtotal, deliveryFee, total: subtotal + deliveryFee, currency: config.currency,
    paymentStatus: "unpaid", fulfilment: "awaiting_payment", provider: null, attempts: [], paidReference: null,
    amountPaid: 0, paidAt: null, history: [{ at, note: "Order placed." }], createdAt: at, adminSeen: false,
  };
  const held = await db().createOrder(order, holdUntil());
  if (!held.ok) throw new OrderError("Someone else has just reserved one of these pets. Go back to your cart to update it.");
  return order;
}

export const orderPath = (o: Order) => `/order/${o.reference}?key=${o.accessToken}`;

/** Returns the provider's payment page, or null when payments aren't set up. */
export async function startPayment(order: Order): Promise<string | null> {
  const provider = activeProvider();
  if (!provider) return null;
  if (order.paidReference || order.fulfilment === "cancelled") throw new OrderError("This order can't be paid for.");
  const held = await db().holdForOrder(order.id, holdUntil());
  if (!held.ok) throw new OrderError("Sorry, a pet in this order is no longer available.");
  const config = getConfig();
  const reference = `${order.reference}-${randomBytes(4).toString("hex")}`;
  await db().updateOrder(order.id, { provider: provider.id, attempts: [...order.attempts, reference], paymentStatus: "unpaid" });
  return provider.initialize({
    reference, amount: order.total, currency: order.currency, email: order.customer.email, name: order.customer.fullName,
    phone: order.customer.phone, storeName: config.name,
    callbackUrl: `${config.siteUrl}/payment/callback?ref=${reference}`,
    cancelUrl: `${config.siteUrl}/payment/callback?ref=${reference}&cancelled=1`,
  });
}

/**
 * The only path to "paid". Asks the provider directly; nothing in the
 * redirect URL or webhook body is trusted beyond which reference to look up.
 */
export async function confirmPayment(reference: string, opts: { cancelled?: boolean } = {}): Promise<Order | null> {
  const order = await db().getOrder({ attempt: reference });
  if (!order) return null;
  if (order.paidReference === reference) return order;
  // Use the provider this attempt was started with, even if you've since switched.
  const providers = [order.provider, order.provider === "paystack" ? "flutterwave" : "paystack"].map(providerByName).filter((p) => p !== null);
  for (const provider of providers) {
    const result = await provider.verify(reference);
    if (result.state === "success") {
      if (result.reference !== reference || result.currency !== order.currency || result.amount < order.total) {
        const note = `Payment ${reference} doesn't match this order (got ${result.currency} ${result.amount / 100}). Check it with ${provider.id}.`;
        if (!order.history.some((h) => h.note === note)) await db().updateOrder(order.id, { paymentStatus: "review" }, note);
        return db().getOrder({ id: order.id });
      }
      const paid = await db().recordPayment(order.id, reference, result.amount);
      if (paid.firstTime && paid.order.paymentStatus === "paid") await sendConfirmation(paid.order);
      return paid.order;
    }
    // A late or failed attempt must not overwrite a paid or newer one.
    const latest = order.attempts.at(-1) === reference && !order.paidReference && order.paymentStatus !== "review";
    if (latest && (result.state === "failed" || opts.cancelled)) {
      const status = result.state === "failed" ? "failed" : "cancelled";
      await db().updateOrder(order.id, { paymentStatus: status }, `Payment ${status} (${reference}).`);
      await db().releaseHolds(order.id);
      return db().getOrder({ id: order.id });
    }
    if (result.state === "failed") break;
  }
  return order;
}
