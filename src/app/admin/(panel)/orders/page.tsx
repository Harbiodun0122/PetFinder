import { OrderTable } from "@/components/OrderTable";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function Orders() {
  await requireAdmin();
  return <><h1 className="h2 mb-6">Orders</h1><OrderTable orders={await db().listOrders()} /></>;
}
