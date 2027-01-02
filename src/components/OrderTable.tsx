import Link from "next/link";
import { formatDate, fulfilmentLabel, money, paymentLabel } from "@/lib/format";
import type { Order } from "@/lib/types";

export function OrderTable({ orders }: { orders: Order[] }) {
  if (!orders.length) return <p className="card p-6 text-muted">No orders yet.</p>;
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-left text-sm [&_td]:p-3 [&_th]:p-3">
        <thead><tr className="border-b border-line text-muted"><th>Order</th><th>Customer</th><th>Pets</th><th>Total</th><th>Payment</th><th>Fulfilment</th></tr></thead>
        <tbody>{orders.map((o) => (
          <tr key={o.id} className="border-b border-line last:border-0">
            <td><Link href={`/admin/orders/${o.id}`} className="font-bold text-forest underline">{o.reference}</Link>{o.adminSeen === false && <span className="ml-2 rounded-full bg-apricot px-2 py-0.5 text-xs font-bold text-pine">New</span>}<br /><span className="text-muted">{formatDate(o.createdAt)}</span></td>
            <td>{o.customer.fullName}</td><td>{o.items.map((i) => i.name).join(", ")}</td><td>{money(o.total, o.currency)}</td>
            <td>{paymentLabel[o.paymentStatus]}</td><td>{fulfilmentLabel[o.fulfilment]}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
