import Link from "next/link";
import { OrderTable } from "@/components/OrderTable";
import { requireAdmin } from "@/lib/auth";
import { getAllPets } from "@/lib/catalog";
import { getConfig } from "@/lib/config";
import { db } from "@/lib/db";
import { money } from "@/lib/format";

export default async function Overview() {
  await requireAdmin();
  const [pets, orders] = await Promise.all([getAllPets(), db().listOrders()]);
  const c = getConfig();
  // Money that was verified, minus cancelled or disputed orders.
  const revenue = orders.filter((o) => o.paymentStatus === "paid" && o.fulfilment !== "cancelled").reduce((s, o) => s + o.amountPaid, 0);
  const pending = orders.filter((o) => !["completed", "cancelled"].includes(o.fulfilment)).length;
  const review = orders.filter((o) => o.paymentStatus === "review").length;
  const stats: [string, string | number][] = [
    ["Pets listed", pets.length], ["Available", pets.filter((p) => p.availability === "available").length], ["Sold", pets.filter((p) => p.status === "sold").length],
    ["Total orders", orders.length], ["Pending orders", pending], ["Total revenue", money(revenue, c.currency, c.locale)],
  ];
  return (
    <>
      <h1 className="h2">Overview</h1>
      {review > 0 && <p role="alert" className="notice mt-5">{review} {review === 1 ? "order has a payment" : "orders have payments"} that need review. <Link href="/admin/orders" className="underline">Open orders</Link></p>}
      <dl className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-3">{stats.map(([label, value]) => <div key={label} className="card p-5"><dt className="text-sm text-muted">{label}</dt><dd className="mt-1 font-display text-3xl font-bold text-pine">{value}</dd></div>)}</dl>
      <h2 className="mt-10 mb-4 text-xl font-bold text-pine">Recent orders</h2>
      <OrderTable orders={orders.slice(0, 5)} />
    </>
  );
}
