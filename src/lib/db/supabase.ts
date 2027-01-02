import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Account, Breed, Category, Message, Order, Pet } from "../types";
import type { Store } from "./store";

const snake = (k: string) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const camel = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
// Only column names are renamed; JSON columns are stored exactly as given.
const rename = (o: object, f: (k: string) => string) => Object.fromEntries(Object.entries(o).map(([k, v]) => [f(k), v]));

export function createSupabaseStore(url: string, secretKey: string): Store {
  const sb = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    // Stock must never be served from a cache.
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });

  function check<T>({ data, error }: { data: T; error: { message: string; code?: string } | null }): T {
    if (error) {
      if (error.code === "23505") throw new Error("That name already exists.");
      if (error.code === "23503") throw new Error("This is still in use, so it can't be deleted.");
      throw new Error(error.message);
    }
    return data;
  }
  const rows = async <T>(q: PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>) =>
    ((check(await q) ?? []) as object[]).map((r) => rename(r, camel) as T);
  const one = async <T>(q: PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>) => (await rows<T>(q))[0] ?? null;
  const exec = async (q: PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>) => { check(await q); };
  const hold = async (fn: string, args: object) => {
    const blocked = check(await sb.rpc(fn, args)) as string[];
    return { ok: blocked.length === 0, unavailable: blocked };
  };
  const getOrder: Store["getOrder"] = async (by) => {
    const q = sb.from("orders").select();
    if (by.id) return one<Order>(q.eq("id", by.id).limit(1));
    if (by.reference) return one<Order>(q.eq("reference", by.reference).limit(1));
    if (by.attempt) return one<Order>(q.contains("attempts", [by.attempt]).limit(1));
    return null;
  };

  return {
    listCategories: () => rows<Category>(sb.from("categories").select().order("sort_order")),
    saveCategory: (c) => exec(sb.from("categories").upsert(rename(c, snake))),
    deleteCategory: (id) => exec(sb.from("categories").delete().eq("id", id)),
    listBreeds: () => rows<Breed>(sb.from("breeds").select().order("id")),
    saveBreed: (b) => exec(sb.from("breeds").upsert(rename(b, snake))),
    deleteBreed: (id) => exec(sb.from("breeds").delete().eq("id", id)),

    listPets: () => rows<Pet>(sb.from("pets").select()),
    getPet: (id) => one<Pet>(sb.from("pets").select().eq("id", id)),
    insertPet: (p) => exec(sb.from("pets").insert(rename(p, snake))),
    updatePet: (id, patch) => exec(sb.from("pets").update(rename(patch, snake)).eq("id", id)),
    async deletePet(id) {
      if ((await this.listOrders()).some((o) => o.items.some((i) => i.petId === id))) throw new Error("This pet is part of an order. Unpublish it instead.");
      await exec(sb.from("pets").delete().eq("id", id));
    },

    async getCart(id) {
      return (await one<{ petIds: string[] }>(sb.from("carts").select().eq("id", id)))?.petIds ?? [];
    },
    setCart: (id, petIds) => exec(sb.from("carts").upsert({ id, pet_ids: petIds, updated_at: new Date().toISOString() })),

    createOrder: (order, until) => hold("create_order", { p_order: rename(order, snake), p_until: until }),
    holdForOrder: (id, until) => hold("hold_for_order", { p_order_id: id, p_until: until }),
    releaseHolds: (id) => exec(sb.rpc("release_holds", { p_order_id: id })),
    async recordPayment(orderId, reference, amount) {
      const firstTime = check(await sb.rpc("record_payment", { p_order_id: orderId, p_reference: reference, p_amount: amount })) as boolean;
      return { firstTime, order: (await getOrder({ id: orderId }))! };
    },
    getOrder,
    listOrders: () => rows<Order>(sb.from("orders").select().order("created_at", { ascending: false })),
    async updateOrder(id, patch, note) {
      if (Object.keys(patch).length) await exec(sb.from("orders").update(rename(patch, snake)).eq("id", id));
      if (note) await exec(sb.rpc("append_history", { p_order_id: id, p_note: note }));
    },

    addMessage: (m) => exec(sb.from("messages").insert(rename(m, snake))),
    listMessages: () => rows<Message>(sb.from("messages").select().order("created_at", { ascending: false })),

    async unseenCounts() {
      const count = async (table: string) => {
        const { count, error } = await sb.from(table).select("id", { count: "exact", head: true }).eq("admin_seen", false);
        if (error) throw new Error(error.message);
        return count ?? 0;
      };
      const [orders, messages] = await Promise.all([count("orders"), count("messages")]);
      return { orders, messages };
    },
    markOrderSeen: (id) => exec(sb.from("orders").update({ admin_seen: true }).eq("id", id)),
    markMessagesSeen: (ids) => exec(sb.from("messages").update({ admin_seen: true }).in("id", ids)),

    async createAccount(a) {
      const { error } = await sb.from("accounts").insert(rename(a, snake));
      if (error) throw new Error(error.code === "23505" ? "EMAIL_TAKEN" : error.message);
    },
    setPassword: (id, passwordHash) => exec(sb.from("accounts").update({ password_hash: passwordHash }).eq("id", id)),
    getAccount: async (by) => by.id
      ? one<Account>(sb.from("accounts").select().eq("id", by.id))
      : by.email ? one<Account>(sb.from("accounts").select().eq("email", by.email)) : null,

    async saveImage(name, bytes, contentType) {
      check(await sb.storage.from("pet-images").upload(name, bytes, { contentType }));
      return sb.storage.from("pet-images").getPublicUrl(name).data.publicUrl;
    },
  };
}
