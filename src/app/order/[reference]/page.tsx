import { CheckCircle2, Clock3, XCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { retryPayment } from "@/actions/checkout";
import { PetImage } from "@/components/PetImage";
import { SubmitButton } from "@/components/SubmitButton";
import { getConfig } from "@/lib/config";
import { db } from "@/lib/db";
import { money, paymentLabel } from "@/lib/format";
import { activeProvider } from "@/lib/payments";

export const metadata: Metadata = { title: "Your order", robots: { index: false }, referrer: "no-referrer" };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ reference: string }>; searchParams: Promise<{ key?: string; problem?: string }> }) {
  const [{ reference }, { key, problem }] = await Promise.all([params, searchParams]);
  const order = await db().getOrder({ reference });
  // The reference alone isn't enough to see someone's address.
  if (!order || order.accessToken !== key) notFound();
  const c = getConfig();
  const m = (n: number) => money(n, order.currency, c.locale);
  const paid = order.paymentStatus === "paid";
  const review = order.paymentStatus === "review";
  const provider = activeProvider();
  const canPay = !order.paidReference && order.fulfilment !== "cancelled" && !review;
  const [Icon, title, body] = paid
    ? [CheckCircle2, "Order confirmed", "Thank you. Your payment is verified and we'll call you to arrange the handover."]
    : review
      ? [Clock3, "We're checking your payment", "We received something that needs a person to look at it. Please don't pay again. We'll contact you."]
      : order.paymentStatus === "failed" || order.paymentStatus === "cancelled"
        ? [XCircle, order.paymentStatus === "failed" ? "Payment failed" : "Payment cancelled", "Your order isn't paid. You can try again while the pets are still available."]
        : [Clock3, "Payment not confirmed yet", !provider ? "Online payment isn't switched on yet, so you haven't been charged. Contact us to arrange payment." : "If you've just paid, check again in a moment. Otherwise you can pay now."];

  return (
    <div className="wrap max-w-3xl py-12">
      <div className="card p-6 sm:p-10">
        <Icon aria-hidden className={`size-12 ${paid ? "text-forest" : "text-amber"}`} />
        <h1 className="h1 mt-4">{title}</h1>
        <p className="mt-2 text-muted">{body}</p>
        {problem && !paid && <p role="alert" className="notice mt-4">{problem === "gone" ? "A pet in this order is no longer available. Please contact us." : problem === "verify" ? "We couldn't reach the payment provider to check. If you were charged, don't pay again. Refresh this page later or contact us." : "We couldn't start the payment. Please try again."}</p>}
        <dl className="mt-6 grid gap-4 border-y border-line py-5 text-sm sm:grid-cols-2">
          <div><dt className="text-muted">Order reference</dt><dd className="font-bold">{order.reference}</dd></div>
          <div><dt className="text-muted">Customer</dt><dd className="font-bold">{order.customer.fullName}</dd></div>
          <div><dt className="text-muted">Payment status</dt><dd className="font-bold" data-testid="payment-status">{paymentLabel[order.paymentStatus]}</dd></div>
          <div><dt className="text-muted">{order.paidReference ? "Total amount paid" : "Amount due"}</dt><dd className="font-bold">{m(order.paidReference ? order.amountPaid : order.total)}</dd></div>
          <div className="sm:col-span-2"><dt className="text-muted">{order.method === "delivery" ? "Home delivery to" : "Collection from"}</dt>
            <dd className="font-bold">{order.method === "delivery" ? `${order.customer.address}, ${order.customer.city}, ${order.customer.state}` : c.collectionAddress}</dd></div>
        </dl>
        <ul className="mt-2 divide-y divide-line">
          {order.items.map((i) => <li key={i.petId} className="flex items-center gap-4 py-3"><PetImage src={i.image} alt={i.name} className="size-16 rounded-lg" /><span className="flex-1"><strong>{i.name}</strong><br /><span className="text-sm text-muted">{i.breed}</span></span><span>{m(i.price)}</span></li>)}
        </ul>
        {order.deliveryFee > 0 && <p className="flex justify-between border-t border-line pt-3 text-sm"><span>Delivery fee</span><span>{m(order.deliveryFee)}</span></p>}
        <div className="mt-6 flex flex-wrap gap-3">
          {canPay && provider && <form action={retryPayment.bind(null, order.reference, order.accessToken)}><SubmitButton className="btn btn-accent">{order.attempts.length ? "Retry payment" : "Pay now"}</SubmitButton></form>}
          {!paid && <Link href="/contact" className="btn btn-ghost">Contact us</Link>}
          <Link href="/shop" className="btn btn-ghost">Continue shopping</Link>
        </div>
      </div>
    </div>
  );
}
