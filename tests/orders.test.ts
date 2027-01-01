// The rules that matter most: no double sales, and "paid" only after verification.
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

Object.assign(process.env, { PETFINDER_DATA_DIR: mkdtempSync(path.join(tmpdir(), "pf-")), PAYMENT_PROVIDER: "paystack", PAYSTACK_SECRET_KEY: "sk_test_fake", PAYSTACK_WEBHOOK_SECRET: "whsec_fake" });

// Stand-in for Paystack's API. Tests decide what "verify" reports.
const provider = new Map<string, { status: string; amount: number; currency?: string }>();
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  if (String(url).endsWith("/initialize")) {
    const body = JSON.parse(String(init!.body));
    provider.set(body.reference, { status: "abandoned", amount: body.amount });
    return Response.json({ data: { authorization_url: "https://checkout.example/x" } });
  }
  const reference = decodeURIComponent(String(url).split("/verify/")[1]);
  const p = provider.get(reference)!;
  return Response.json({ data: { reference, currency: "NGN", ...p } });
}) as typeof fetch;

const { placeOrder, startPayment, confirmPayment, checkoutSchema } = await import("../src/lib/orders");
const { db } = await import("../src/lib/db");
const { providerByName } = await import("../src/lib/payments");

const form = checkoutSchema.parse({ fullName: "Ada Obi", email: "ada@example.com", phone: "08031234567", method: "delivery", address: "1 Allen Avenue", city: "Ikeja", state: "Lagos", agree: "on" });
const last = async (ref: string) => (await db().getOrder({ reference: ref }))!.attempts.at(-1)!;
const pet = async (id: string) => (await db().getPet(id))!;

test("delivery needs an address; collection doesn't", () => {
  const base = { fullName: "Ada Obi", email: "a@b.co", phone: "08031234567", agree: "on" };
  assert.equal(checkoutSchema.safeParse({ ...base, method: "delivery" }).success, false);
  assert.equal(checkoutSchema.safeParse({ ...base, method: "collection" }).success, true);
});

test("two buyers can't hold the same animal", async () => {
  const results = await Promise.allSettled([placeOrder(form, ["pet-bella"]), placeOrder(form, ["pet-bella"])]);
  assert.deepEqual(results.map((r) => r.status).sort(), ["fulfilled", "rejected"]);
});

test("totals come from stored prices plus one delivery fee", async () => {
  const o = await placeOrder(form, ["pet-cocoa", "pet-sunny", "pet-cocoa"]);
  assert.equal(o.items.length, 2);
  assert.equal(o.total, 4_500_000 + 2_500_000 + 800_000);
});

test("paid only when the provider says so, and then the pet is sold", async () => {
  const o = await placeOrder(form, ["pet-rex"]);
  await startPayment(o);
  const ref = await last(o.reference);
  assert.equal((await confirmPayment(ref))!.paymentStatus, "unpaid");
  assert.equal((await pet("pet-rex")).status, "available");
  provider.set(ref, { status: "success", amount: o.total });
  assert.equal((await confirmPayment(ref))!.paymentStatus, "paid");
  assert.equal((await pet("pet-rex")).status, "sold");
  await confirmPayment(ref); // repeat webhooks are harmless
  assert.equal((await db().getOrder({ id: o.id }))!.history.filter((h) => h.note.startsWith("Payment verified")).length, 1);
  await assert.rejects(placeOrder(form, ["pet-rex"]));
});

test("underpayment is flagged, not accepted", async () => {
  const o = await placeOrder(form, ["pet-luna"]);
  await startPayment(o);
  const ref = await last(o.reference);
  provider.set(ref, { status: "success", amount: 100 });
  assert.equal((await confirmPayment(ref))!.paymentStatus, "review");
  assert.equal((await pet("pet-luna")).status, "available");
});

test("cancelling releases the hold; a late success still counts if the pet is free", async () => {
  const o = await placeOrder(form, ["pet-nala"]);
  await startPayment(o);
  const ref = await last(o.reference);
  assert.equal((await confirmPayment(ref, { cancelled: true }))!.paymentStatus, "cancelled");
  assert.equal((await pet("pet-nala")).reservedOrderId, null);
  provider.set(ref, { status: "success", amount: o.total });
  assert.equal((await confirmPayment(ref))!.paymentStatus, "paid");
});

test("paying after someone else got the pet goes to review", async () => {
  const first = await placeOrder(form, ["pet-simba"]);
  await startPayment(first);
  const ref = await last(first.reference);
  await db().updatePet("pet-simba", { reservedUntil: new Date(0).toISOString() });
  await placeOrder(form, ["pet-simba"]);
  provider.set(ref, { status: "success", amount: first.total });
  assert.equal((await confirmPayment(ref))!.paymentStatus, "review");
  assert.equal((await pet("pet-simba")).status, "available");
});

test("webhooks need a valid signature", () => {
  const p = providerByName("paystack")!;
  const raw = JSON.stringify({ event: "charge.success", data: { reference: "abc" } });
  const t = Math.floor(Date.now() / 1000);
  const sig = (secret: string, data: string) => createHmac("sha512", secret).update(data).digest("hex");
  assert.equal(p.readWebhook(raw, new Headers()), null);
  assert.equal(p.readWebhook(raw, new Headers({ "paystack-signature": `t=${t},v1=whk_1:${sig("wrong", `${t}.${raw}`)}` })), null);
  assert.equal(p.readWebhook(raw, new Headers({ "paystack-signature": `t=${t - 900},v1=whk_1:${sig("whsec_fake", `${t - 900}.${raw}`)}` })), null);
  assert.deepEqual(p.readWebhook(raw, new Headers({ "paystack-signature": `t=${t},v1=whk_1:${sig("whsec_fake", `${t}.${raw}`)}` })), { reference: "abc" });
  assert.deepEqual(p.readWebhook(raw, new Headers({ "x-paystack-signature": sig("sk_test_fake", raw) })), { reference: "abc" });
});
