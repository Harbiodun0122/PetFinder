import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });
  return Response.json(await db().unseenCounts(), { headers: { "Cache-Control": "no-store" } });
}
