import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export interface InitInput { reference: string; amount: number; currency: string; email: string; name: string; phone: string; callbackUrl: string; cancelUrl: string; storeName: string }
export type Verification =
  | { state: "success"; amount: number; currency: string; reference: string }
  | { state: "failed" | "pending" };

export interface PaymentProvider {
  id: "paystack" | "flutterwave";
  initialize(input: InitInput): Promise<string>;
  verify(reference: string): Promise<Verification>;
  /** Returns the payment reference if the webhook is genuine, null otherwise. */
  readWebhook(rawBody: string, headers: Headers): { reference: string | null } | null;
}

const safeEqual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const hmac = (secret: string, data: string) => createHmac("sha512", secret).update(data).digest("hex");

async function call(url: string, secret: string, body?: object) {
  const res = await fetch(url, {
    method: body ? "POST" : "GET", cache: "no-store", signal: AbortSignal.timeout(15000),
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  return { ok: res.ok, json };
}
const parse = (raw: string) => { try { return JSON.parse(raw); } catch { return null; } };

function paystack(secret: string, signingSecret: string): PaymentProvider {
  const base = "https://api.paystack.co";
  return {
    id: "paystack",
    async initialize(i) {
      const { ok, json } = await call(`${base}/transaction/initialize`, secret, {
        email: i.email, amount: i.amount, currency: i.currency, reference: i.reference, callback_url: i.callbackUrl,
        metadata: { cancel_action: i.cancelUrl },
      });
      if (!ok || !json?.data?.authorization_url) throw new Error(`Paystack: ${json?.message ?? "could not start the payment"}`);
      return json.data.authorization_url;
    },
    async verify(reference) {
      const { ok, json } = await call(`${base}/transaction/verify/${encodeURIComponent(reference)}`, secret);
      const d = json?.data;
      if (!ok || !d) return { state: "pending" };
      if (d.status === "success") return { state: "success", amount: d.amount, currency: d.currency, reference: d.reference };
      return { state: d.status === "failed" || d.status === "reversed" ? "failed" : "pending" };
    },
    readWebhook(raw, headers) {
      let genuine = false;
      // Current scheme: Paystack-Signature: t=<unix>,v1=<key id>:<hmac of "t.body">
      const signed = headers.get("paystack-signature");
      if (signed && signingSecret) {
        const parts = signed.split(",").map((p) => p.trim());
        const t = parts.find((p) => p.startsWith("t="))?.slice(2) ?? "";
        if (Math.abs(Date.now() / 1000 - Number(t)) <= 300) {
          const expected = hmac(signingSecret, `${t}.${raw}`);
          genuine = parts.some((p) => p.startsWith("v1=") && safeEqual(p.slice(p.indexOf(":") + 1), expected));
        }
      }
      // Older scheme, still sent while your account has a secret key.
      const legacy = headers.get("x-paystack-signature");
      if (!genuine && legacy) genuine = safeEqual(legacy, hmac(secret, raw));
      if (!genuine) return null;
      const body = parse(raw);
      return { reference: body?.event === "charge.success" ? body.data?.reference ?? null : null };
    },
  };
}

function flutterwave(secret: string, webhookHash: string): PaymentProvider {
  const base = "https://api.flutterwave.com/v3";
  return {
    id: "flutterwave",
    async initialize(i) {
      const { ok, json } = await call(`${base}/payments`, secret, {
        tx_ref: i.reference, amount: i.amount / 100, currency: i.currency, redirect_url: i.callbackUrl,
        customer: { email: i.email, name: i.name, phonenumber: i.phone }, customizations: { title: i.storeName },
      });
      if (!ok || !json?.data?.link) throw new Error(`Flutterwave: ${json?.message ?? "could not start the payment"}`);
      return json.data.link;
    },
    async verify(reference) {
      const { ok, json } = await call(`${base}/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`, secret);
      const d = json?.data;
      if (!ok || !d) return { state: "pending" };
      if (d.status === "successful") return { state: "success", amount: Math.round(Number(d.amount) * 100), currency: d.currency, reference: d.tx_ref };
      return { state: d.status === "failed" ? "failed" : "pending" };
    },
    readWebhook(raw, headers) {
      const hash = headers.get("verif-hash");
      if (!webhookHash || !hash || !safeEqual(hash, webhookHash)) return null;
      const body = parse(raw);
      return { reference: body?.data?.tx_ref ?? body?.txRef ?? null };
    },
  };
}

/** A provider by name, if its keys are set. Used for verifying older orders too. */
export function providerByName(name: string | null | undefined): PaymentProvider | null {
  const e = process.env;
  if (name === "paystack" && e.PAYSTACK_SECRET_KEY) return paystack(e.PAYSTACK_SECRET_KEY, e.PAYSTACK_WEBHOOK_SECRET ?? "");
  if (name === "flutterwave" && e.FLUTTERWAVE_SECRET_KEY) return flutterwave(e.FLUTTERWAVE_SECRET_KEY, e.FLUTTERWAVE_WEBHOOK_HASH ?? "");
  return null;
}
/** The provider new payments go through, or null if payments are not set up. */
export const activeProvider = () => providerByName(process.env.PAYMENT_PROVIDER?.trim().toLowerCase());
