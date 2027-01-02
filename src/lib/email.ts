import "server-only";
import { getConfig } from "./config";
import { money } from "./format";
import type { Order } from "./types";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Does nothing until RESEND_API_KEY and EMAIL_FROM are set. Never blocks an order. */
export async function sendConfirmation(order: Order) {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  if (!key || !from) return;
  const c = getConfig();
  const lines = order.items.map((i) => `<li>${esc(i.name)} (${esc(i.breed)}): ${money(i.price, order.currency, c.locale)}</li>`).join("");
  const where = order.method === "collection" ? `Collection from ${c.collectionAddress}` : `Delivery to ${order.customer.address}, ${order.customer.city}, ${order.customer.state}`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from, to: order.customer.email, reply_to: c.email, subject: `Your ${c.name} order ${order.reference}`,
        html: `<p>Hello ${esc(order.customer.fullName)},</p><p>Your payment is confirmed. Order <strong>${order.reference}</strong>:</p><ul>${lines}</ul><p>Total paid: ${money(order.amountPaid, order.currency, c.locale)}<br>${esc(where)}</p><p>We will call you on ${esc(order.customer.phone)} to arrange the handover.</p>`,
      }),
    });
    if (!res.ok) console.error("Confirmation email failed", order.reference, res.status);
  } catch (e) {
    console.error("Confirmation email failed", order.reference, e);
  }
}

/** Without email settings, local development prints the link in the terminal instead. */
export const resetEmailAvailable = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM) || process.env.NODE_ENV !== "production";

export async function sendPasswordReset(to: string, link: string) {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  const c = getConfig();
  if (!key || !from) {
    // Never written to production logs: anyone reading them could take over the account.
    if (process.env.NODE_ENV !== "production") console.log(`\nPassword reset link for ${to}:\n${link}\n`);
    return;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from, to, reply_to: c.email, subject: `Reset your ${c.name} password`,
        html: `<p>Someone asked to reset the password for this email.</p><p><a href="${esc(link)}">Choose a new password</a>. The link works for 30 minutes.</p><p>If this wasn't you, ignore this email.</p>`,
      }),
    });
    if (!res.ok) console.error("Reset email failed", res.status);
  } catch (e) {
    console.error("Reset email failed", e);
  }
}
