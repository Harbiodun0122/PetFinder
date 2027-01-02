import assert from "node:assert/strict";
import { test } from "node:test";

Object.assign(process.env, { FLUTTERWAVE_SECRET_KEY: "FLWSECK_TEST-fake", FLUTTERWAVE_WEBHOOK_HASH: "my-hash" });
const { providerByName } = await import("../src/lib/payments");

test("Flutterwave amounts, verification and webhook hash", async () => {
  const sent: { url: string; body?: Record<string, unknown> }[] = [];
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    sent.push({ url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    return Response.json(String(url).endsWith("/payments")
      ? { data: { link: "https://checkout.example/pay" } }
      : { data: { status: "successful", amount: 465000, currency: "NGN", tx_ref: "PF-1" } });
  }) as typeof fetch;
  const f = providerByName("flutterwave")!;
  await f.initialize({ reference: "PF-1", amount: 46_500_000, currency: "NGN", email: "a@b.co", name: "Ada", phone: "0803", callbackUrl: "http://x/cb", cancelUrl: "http://x/c", storeName: "PetFinder" });
  assert.equal(sent[0].body!.amount, 465000); // naira, not kobo
  assert.deepEqual(await f.verify("PF-1"), { state: "success", amount: 46_500_000, currency: "NGN", reference: "PF-1" });
  assert.match(sent[1].url, /verify_by_reference\?tx_ref=PF-1$/);
  assert.equal(f.readWebhook("{}", new Headers({ "verif-hash": "wrong" })), null);
  assert.deepEqual(f.readWebhook('{"data":{"tx_ref":"PF-1"}}', new Headers({ "verif-hash": "my-hash" })), { reference: "PF-1" });
});
