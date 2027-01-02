import { NextResponse } from "next/server";
import { getConfig } from "@/lib/config";
import { db } from "@/lib/db";
import { confirmPayment, orderPath } from "@/lib/orders";

/** The provider sends the customer back here. The URL proves nothing; we verify. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  // Flutterwave adds tx_ref and status; fall back to tx_ref if it rewrites our query.
  const reference = (q.get("ref") ?? q.get("tx_ref") ?? "").split("?")[0];
  const { siteUrl } = getConfig();
  const cancelled = q.get("cancelled") === "1" || q.get("status") === "cancelled";
  let path = "/";
  try {
    const order = await confirmPayment(reference, { cancelled });
    if (order) path = orderPath(order);
  } catch (e) {
    console.error("Verification failed", reference, e);
    const order = await db().getOrder({ attempt: reference });
    if (order) path = `${orderPath(order)}&problem=verify`;
  }
  return NextResponse.redirect(new URL(path, siteUrl), 303);
}
