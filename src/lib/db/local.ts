import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { availabilityOf } from "../availability";
import type { Account, Breed, Category, Message, Order, Pet } from "../types";
import { seedData } from "./seed";
import type { Store } from "./store";

interface Data { categories: Category[]; breeds: Breed[]; pets: Pet[]; carts: Record<string, string[]>; orders: Order[]; messages: Message[]; accounts: Account[] }

/**
 * A JSON file standing in for the database, so the shop runs with no setup.
 * For one server process only. Use Supabase in production.
 */
export function createLocalStore(dir = process.env.PETFINDER_DATA_DIR || path.join(process.cwd(), ".data")): Store {
  const file = path.join(dir, "db.json");
  let queue: Promise<unknown> = Promise.resolve();

  async function load(): Promise<Data> {
    try {
      // Data files from earlier versions have no accounts list yet.
      return { accounts: [], ...JSON.parse(await readFile(file, "utf8")) } as Data;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
      return { ...seedData(), carts: {}, orders: [], messages: [], accounts: [] };
    }
  }
  /** Runs one read or write at a time, which makes each write atomic. */
  function run<T>(fn: (d: Data) => T, write = false): Promise<T> {
    const next = queue.then(async () => {
      const data = await load();
      const result = fn(data);
      if (write) {
        await mkdir(dir, { recursive: true });
        await writeFile(`${file}.tmp`, JSON.stringify(data, null, 1));
        await rename(`${file}.tmp`, file);
      }
      return result;
    });
    queue = next.catch(() => {});
    return next;
  }
  const upsert = <T extends { id: string }>(list: T[], item: T) => {
    const i = list.findIndex((x) => x.id === item.id);
    if (i < 0) list.push(item); else list[i] = item;
  };
  const now = () => new Date().toISOString();

  function hold(d: Data, order: Order, until: string) {
    const unavailable = order.items.filter(({ petId }) => {
      const p = d.pets.find((x) => x.id === petId);
      if (!p || p.publishState !== "published" || p.status === "sold") return true;
      return availabilityOf(p) === "reserved" && p.reservedOrderId !== order.id;
    }).map((i) => i.petId);
    if (!unavailable.length) {
      for (const p of d.pets) if (order.items.some((i) => i.petId === p.id)) Object.assign(p, { reservedOrderId: order.id, reservedUntil: until });
    }
    return { ok: !unavailable.length, unavailable };
  }
  const findOrder = (d: Data, id: string) => {
    const o = d.orders.find((x) => x.id === id);
    if (!o) throw new Error("Order not found");
    return o;
  };

  return {
    listCategories: () => run((d) => d.categories.sort((a, b) => a.sortOrder - b.sortOrder)),
    saveCategory: (c) => run((d) => upsert(d.categories, c), true),
    deleteCategory: (id) => run((d) => {
      if (d.pets.some((p) => p.categoryId === id)) throw new Error("This category still has pets. Move or delete them first.");
      d.categories = d.categories.filter((c) => c.id !== id);
      d.breeds = d.breeds.filter((b) => b.categoryId !== id);
    }, true),
    listBreeds: () => run((d) => d.breeds),
    saveBreed: (b) => run((d) => {
      if (d.breeds.some((x) => x.id !== b.id && x.categoryId === b.categoryId && x.name.toLowerCase() === b.name.toLowerCase())) throw new Error(`"${b.name}" already exists in this category.`);
      upsert(d.breeds, b);
    }, true),
    deleteBreed: (id) => run((d) => {
      if (d.pets.some((p) => p.breedId === id)) throw new Error("Pets are listed under this breed. Change them first.");
      d.breeds = d.breeds.filter((b) => b.id !== id);
    }, true),

    listPets: () => run((d) => d.pets),
    getPet: (id) => run((d) => d.pets.find((p) => p.id === id) ?? null),
    insertPet: (p) => run((d) => { d.pets.push(p); }, true),
    updatePet: (id, patch) => run((d) => {
      const p = d.pets.find((x) => x.id === id);
      if (!p) throw new Error("Pet not found");
      Object.assign(p, patch);
    }, true),
    deletePet: (id) => run((d) => {
      if (d.orders.some((o) => o.items.some((i) => i.petId === id))) throw new Error("This pet is part of an order. Unpublish it instead.");
      d.pets = d.pets.filter((p) => p.id !== id);
    }, true),

    getCart: (id) => run((d) => d.carts[id] ?? []),
    setCart: (id, petIds) => run((d) => { d.carts[id] = petIds; }, true),

    createOrder: (order, until) => run((d) => {
      const result = hold(d, order, until);
      if (result.ok) d.orders.push(order);
      return result;
    }, true),
    holdForOrder: (id, until) => run((d) => hold(d, findOrder(d, id), until), true),
    releaseHolds: (id) => run((d) => {
      for (const p of d.pets) if (p.reservedOrderId === id && p.status !== "sold") Object.assign(p, { reservedOrderId: null, reservedUntil: null });
    }, true),
    recordPayment: (orderId, reference, amount) => run((d) => {
      const order = findOrder(d, orderId);
      if (order.paidReference) {
        if (order.paidReference !== reference && !order.history.some((h) => h.note.includes(reference))) {
          order.history.push({ at: now(), note: `Second payment received (${reference}). Refund it.` });
          order.paymentStatus = "review";
        }
        return { order, firstTime: false };
      }
      const pets = order.items.map((i) => d.pets.find((p) => p.id === i.petId));
      const conflict = order.fulfilment === "cancelled" || pets.some((p) => !p || p.status === "sold" || (availabilityOf(p) === "reserved" && p.reservedOrderId !== orderId));
      // Money arriving is news even if the order was already opened.
      Object.assign(order, { paidReference: reference, amountPaid: amount, paidAt: now(), adminSeen: false });
      if (conflict) {
        order.paymentStatus = "review";
        order.history.push({ at: now(), note: "Payment arrived, but the order was cancelled or a pet was no longer free. Contact the customer or refund." });
      } else {
        order.paymentStatus = "paid";
        order.fulfilment = "processing";
        order.history.push({ at: now(), note: `Payment verified (${reference}).` });
        for (const p of pets) Object.assign(p!, { status: "sold", reservedOrderId: orderId, reservedUntil: null });
      }
      return { order, firstTime: true };
    }, true),
    getOrder: (by) => run((d) => d.orders.find((o) => (by.id && o.id === by.id) || (by.reference && o.reference === by.reference) || (by.attempt && o.attempts.includes(by.attempt))) ?? null),
    listOrders: () => run((d) => [...d.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
    updateOrder: (id, patch, note) => run((d) => {
      const o = findOrder(d, id);
      Object.assign(o, patch);
      if (note) o.history.push({ at: now(), note });
    }, true),

    addMessage: (m) => run((d) => { d.messages.unshift(m); }, true),
    listMessages: () => run((d) => d.messages),

    unseenCounts: () => run((d) => ({ orders: d.orders.filter((o) => o.adminSeen === false).length, messages: d.messages.filter((m) => m.adminSeen === false).length })),
    markOrderSeen: (id) => run((d) => { const o = d.orders.find((x) => x.id === id); if (o) o.adminSeen = true; }, true),
    markMessagesSeen: (ids) => run((d) => { for (const m of d.messages) if (ids.includes(m.id)) m.adminSeen = true; }, true),

    createAccount: (a) => run((d) => {
      if (d.accounts.some((x) => x.email === a.email)) throw new Error("EMAIL_TAKEN");
      d.accounts.push(a);
    }, true),
    setPassword: (id, passwordHash) => run((d) => { const a = d.accounts.find((x) => x.id === id); if (a) a.passwordHash = passwordHash; }, true),
    getAccount: (by) => run((d) => d.accounts.find((a) => (by.id && a.id === by.id) || (by.email && a.email === by.email)) ?? null),

    async saveImage(name, bytes) {
      await mkdir(path.join(dir, "uploads"), { recursive: true });
      await writeFile(path.join(dir, "uploads", name), bytes);
      return `/uploads/${name}`;
    },
  };
}
