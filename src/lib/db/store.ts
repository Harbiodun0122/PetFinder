import type { Account, Breed, Category, Message, Order, Pet } from "../types";

export interface HoldResult { ok: boolean; unavailable: string[] }
export interface PaidResult { order: Order; firstTime: boolean }

/**
 * Both databases implement this. The three methods that move stock
 * (createOrder, holdForOrder, recordPayment) must be atomic.
 */
export interface Store {
  listCategories(): Promise<Category[]>;
  saveCategory(c: Category): Promise<void>;
  deleteCategory(id: string): Promise<void>;
  listBreeds(): Promise<Breed[]>;
  saveBreed(b: Breed): Promise<void>;
  deleteBreed(id: string): Promise<void>;

  listPets(): Promise<Pet[]>;
  getPet(id: string): Promise<Pet | null>;
  insertPet(p: Pet): Promise<void>;
  /** Only the fields given are written, so a stale form can't undo a sale. */
  updatePet(id: string, patch: Partial<Pet>): Promise<void>;
  deletePet(id: string): Promise<void>;

  getCart(id: string): Promise<string[]>;
  setCart(id: string, petIds: string[]): Promise<void>;

  /** Holds every pet in the order, or none of them. */
  createOrder(order: Order, holdUntil: string): Promise<HoldResult>;
  /** Renews the hold before a retry. */
  holdForOrder(orderId: string, holdUntil: string): Promise<HoldResult>;
  releaseHolds(orderId: string): Promise<void>;
  /** Call only after the provider has confirmed the money. Safe to repeat. */
  recordPayment(orderId: string, reference: string, amount: number): Promise<PaidResult>;
  getOrder(by: { id?: string; reference?: string; attempt?: string }): Promise<Order | null>;
  listOrders(): Promise<Order[]>;
  updateOrder(id: string, patch: Partial<Pick<Order, "paymentStatus" | "fulfilment" | "provider" | "attempts">>, note?: string): Promise<void>;

  addMessage(m: Message): Promise<void>;
  listMessages(): Promise<Message[]>;

  /** Orders and messages nobody in the admin panel has opened yet. */
  unseenCounts(): Promise<{ orders: number; messages: number }>;
  markOrderSeen(id: string): Promise<void>;
  markMessagesSeen(ids: string[]): Promise<void>;

  /** Throws if the email already has an account. */
  createAccount(a: Account): Promise<void>;
  setPassword(accountId: string, passwordHash: string): Promise<void>;
  getAccount(by: { id?: string; email?: string }): Promise<Account | null>;

  /** Returns the public URL of the stored image. */
  saveImage(name: string, bytes: Uint8Array, contentType: string): Promise<string>;
}
