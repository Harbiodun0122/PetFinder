import "server-only";
import { headers } from "next/headers";

const hits = new Map<string, number[]>();

/** In-memory and per server instance. Add your host's rate limiting as well. */
export async function allow(action: string, limit: number, minutes: number) {
  const h = await headers();
  const key = `${action}:${h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local"}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < minutes * 60_000);
  if (recent.length >= limit) return false;
  recent.push(now);
  if (hits.size > 5000) hits.clear();
  hits.set(key, recent);
  return true;
}
