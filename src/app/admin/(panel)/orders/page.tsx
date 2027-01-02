import Link from "next/link";
import { OrderTable } from "@/components/OrderTable";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { fulfilmentLabel } from "@/lib/format";

export default async function Orders({ searchParams }: { searchParams: Promise<{ q?: string; fulfilment?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const q = String(params.q ?? "").trim();
  const status = String(params.fulfilment ?? "");
  const all = await db().listOrders();
  const orders = all.filter((o) =>
    (!status || o.fulfilment === status) && (!q || o.reference.toLowerCase().includes(q.toLowerCase())));
  const filtering = !!(q || status);

  return (
    <>
      <h1 className="h2 mb-6">Orders</h1>
      {/* A plain GET form, so a filtered view can be bookmarked and survives a refresh. */}
      <form key={`${q}|${status}`} action="/admin/orders" role="search" className="mb-4 flex flex-wrap items-end gap-3">
        <label className="min-w-52 flex-1 text-sm font-semibold">Reference number
          <input name="q" type="search" defaultValue={q} placeholder="PF-1A2B3C4D5E" className="field mt-1" />
        </label>
        <label className="text-sm font-semibold">Fulfilment
          <select name="fulfilment" defaultValue={status} className="field mt-1">
            <option value="">All</option>
            {Object.entries(fulfilmentLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <button className="btn btn-primary">Apply</button>
        {filtering && <Link href="/admin/orders" className="py-2.5 text-sm font-semibold text-forest underline">Clear</Link>}
      </form>
      {filtering && <p role="status" className="mb-3 text-sm text-muted">Showing {orders.length} of {all.length} orders</p>}
      {filtering && !orders.length ? <p className="card p-6 text-muted">No orders match. Check the reference or clear the filters.</p> : <OrderTable orders={orders} />}
    </>
  );
}
