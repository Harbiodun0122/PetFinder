import { notFound } from "next/navigation";
import { updateOrder } from "@/actions/admin";
import { Flash } from "@/components/Flash";
import { MarkSeen } from "@/components/MarkSeen";
import { SubmitButton } from "@/components/SubmitButton";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, fulfilmentLabel, money, paymentLabel } from "@/lib/format";

export default async function OrderDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string; error?: string }> }) {
  await requireAdmin();
  const order = await db().getOrder({ id: (await params).id });
  if (!order) notFound();
  const m = (n: number) => money(n, order.currency);
  const c = order.customer;
  const rows = (list: [string, string][]) => <dl className="space-y-2 text-sm">{list.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold break-words">{v}</dd></div>)}</dl>;
  return (
    <>
      <Flash {...await searchParams} />
      {order.adminSeen === false && <MarkSeen orderId={order.id} />}
      <h1 className="h2 mb-6">Order {order.reference}</h1>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5"><h2 className="mb-3 font-bold text-pine">Customer</h2>
          {rows([["Name", c.fullName], ["Email", c.email], ["Phone", c.phone], ["Method", order.method === "delivery" ? "Home delivery" : "Collection"],
            ...(order.method === "delivery" ? [["Address", `${c.address}, ${c.city}, ${c.state}`] as [string, string]] : []), ["Instructions", order.instructions || "None"]])}
        </section>
        <section className="card p-5"><h2 className="mb-3 font-bold text-pine">Payment</h2>
          {rows([["Status", paymentLabel[order.paymentStatus]], ["Provider", order.provider ?? "Not started"], ["Total", m(order.total)], ["Paid", m(order.amountPaid)], ["Reference", order.paidReference ?? order.attempts.at(-1) ?? "None"]])}
        </section>
        <section className="card p-5"><h2 className="mb-3 font-bold text-pine">Pets</h2>
          {rows([...order.items.map((i) => [`${i.name} (${i.breed})`, m(i.price)] as [string, string]), ["Delivery fee", m(order.deliveryFee)]])}
        </section>
        <section className="card p-5"><h2 className="mb-3 font-bold text-pine">Fulfilment</h2>
          <form action={updateOrder.bind(null, order.id)} className="flex flex-wrap gap-2">
            <select name="fulfilment" aria-label="Fulfilment status" defaultValue={order.fulfilment} key={order.fulfilment} className="field !w-auto flex-1">
              {Object.entries(fulfilmentLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <SubmitButton>Update status</SubmitButton>
          </form>
          <p className="mt-2 text-xs text-muted">Cancelling releases any hold. It does not refund money or relist a sold pet.</p>
        </section>
        <section className="card p-5 lg:col-span-2"><h2 className="mb-3 font-bold text-pine">History</h2>
          <ol className="space-y-2 text-sm">{order.history.map((h, i) => <li key={i} className="flex flex-wrap gap-x-4"><span className="text-muted">{formatDate(h.at)}</span><span>{h.note}</span></li>)}</ol>
        </section>
      </div>
    </>
  );
}
