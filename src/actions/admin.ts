"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin, signIn, signOut } from "@/lib/auth";
import { db } from "@/lib/db";
import { slugify } from "@/lib/format";
import { allow } from "@/lib/ratelimit";
import type { Pet } from "@/lib/types";
import type { FormState } from "./checkout";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
const back = (path: string, key: "done" | "error", text: string) => `${path}?${key}=${encodeURIComponent(text)}`;

export async function login(_: FormState, form: FormData): Promise<FormState> {
  if (!(await allow("login", 6, 15))) return { message: "Too many attempts. Wait 15 minutes." };
  if (!(await signIn(str(form, "email"), String(form.get("password") ?? "")))) return { message: "That email and password don't match.", values: { email: str(form, "email") } };
  redirect("/admin");
}
export async function logout() { await signOut(); redirect("/admin/login"); }

const petSchema = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(60),
  categoryId: z.string().min(1, "Choose a category."),
  breedId: z.string().default(""),
  newBreed: z.string().trim().max(60).default(""),
  price: z.coerce.number({ error: "Enter a price." }).min(0, "Price can't be negative.").max(1_000_000_000),
  birthDate: z.iso.date("Enter the date of birth (an estimate is fine).").refine((d) => new Date(d) <= new Date(), "The date of birth is in the future."),
  gender: z.enum(["male", "female", "unknown"]),
  location: z.string().trim().min(2, "Enter where the pet is.").max(100),
  description: z.string().trim().min(10, "Write a short description.").max(3000),
  temperament: z.string().trim().max(1000).default(""),
  health: z.string().trim().max(2000).default(""),
  vaccination: z.string().trim().max(2000).default(""),
  care: z.string().trim().max(3000).default(""),
  notes: z.string().trim().max(2000).default(""),
  status: z.enum(["available", "sold"]),
  publishState: z.enum(["draft", "in_review", "published"]),
});

const TYPES = [["jpg", "image/jpeg", [0xff, 0xd8, 0xff]], ["png", "image/png", [0x89, 0x50, 0x4e, 0x47]], ["webp", "image/webp", [0x52, 0x49, 0x46, 0x46]]] as const;

async function upload(files: File[]) {
  const checked: { name: string; bytes: Uint8Array; type: string }[] = [];
  for (const file of files) {
    if (file.size > 5 * 1024 * 1024) throw new Error(`${file.name} is over 5 MB.`);
    const bytes = new Uint8Array(await file.arrayBuffer());
    // Check the contents, not the file name the browser sent.
    const kind = TYPES.find(([, , magic]) => magic.every((b, i) => bytes[i] === b));
    if (!kind) throw new Error(`${file.name} isn't a JPG, PNG or WebP photo.`);
    checked.push({ name: `${randomUUID()}.${kind[0]}`, bytes, type: kind[1] });
  }
  return Promise.all(checked.map((c) => db().saveImage(c.name, c.bytes, c.type)));
}

export async function savePet(id: string | null, _: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const values = Object.fromEntries([...form].filter(([k, v]) => typeof v === "string" && !k.startsWith("$")).map(([k, v]) => [k, String(v)]));
  const parsed = petSchema.safeParse(values);
  if (!parsed.success) return { values, message: "Check the highlighted fields.", errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  const input = parsed.data;
  const fail = (field: string, text: string): FormState => ({ values, message: text, errors: { [field]: text } });
  const reviewed = form.get("reviewed") === "on";
  const publishing = input.publishState === "published";
  if (publishing && !reviewed) return fail("reviewed", "Confirm the review before publishing.");
  if (publishing && (!input.health || input.price <= 0)) return fail(input.health ? "price" : "health", "A published listing needs a price and health information.");

  let petId = id;
  try {
    const existing = id ? await db().getPet(id) : null;
    if (id && !existing) return { values, message: "This pet no longer exists." };
    const breeds = await db().listBreeds();
    let breedId = input.breedId;
    if (input.newBreed) {
      const same = breeds.find((b) => b.categoryId === input.categoryId && b.name.toLowerCase() === input.newBreed.toLowerCase());
      breedId = same?.id ?? `breed-${randomUUID()}`;
    } else if (!breeds.some((b) => b.id === breedId && b.categoryId === input.categoryId)) {
      return fail("breedId", "Choose a breed in this category, or type a new one.");
    }
    const keep = form.getAll("keep").map(String).filter((u) => existing?.images.includes(u));
    const added = await upload(form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0));
    const urls = str(form, "imageUrls").split(/\s+/).filter((u) => /^https:\/\//.test(u));
    const images = [...keep, ...added, ...urls].slice(0, 12);
    const cover = str(form, "cover");
    if (images.includes(cover)) images.sort((a, b) => Number(b === cover) - Number(a === cover));
    if (publishing && !images.length) return fail("photos", "Add at least one photo before publishing.");
    if (input.newBreed && !breeds.some((b) => b.id === breedId)) await db().saveBreed({ id: breedId, categoryId: input.categoryId, name: input.newBreed });

    const { newBreed: _n, status, price, ...rest } = input;
    const fields = {
      ...rest, breedId, images, price: Math.round(price * 100), featured: form.get("featured") === "on",
      reviewedAt: publishing ? existing?.reviewedAt ?? new Date().toISOString() : reviewed ? existing?.reviewedAt ?? new Date().toISOString() : null,
    };
    // Only touch stock if the admin changed it, so an open form can't undo a sale.
    const stock = status !== str(form, "originalStatus") ? { status, reservedOrderId: null, reservedUntil: null } : {};
    if (existing) await db().updatePet(existing.id, { ...fields, ...stock });
    else {
      petId = `pet-${randomUUID()}`;
      const breedName = input.newBreed || breeds.find((b) => b.id === breedId)?.name || "";
      const pet: Pet = { ...fields, id: petId, slug: `${slugify(`${input.name} ${breedName}`)}-${petId.slice(-6)}`, status, reservedOrderId: null, reservedUntil: null, createdAt: new Date().toISOString() };
      await db().insertPet(pet);
    }
  } catch (e) {
    console.error(e);
    return { values, message: message(e) };
  }
  revalidatePath("/", "layout");
  redirect(back(`/admin/pets/${petId}`, "done", "Saved."));
}

export async function petAction(id: string, what: "sold" | "available" | "unpublish" | "delete") {
  await requireAdmin();
  let to = back("/admin/pets", "done", "Updated.");
  try {
    if (what === "delete") await db().deletePet(id);
    else if (what === "unpublish") await db().updatePet(id, { publishState: "draft" });
    else await db().updatePet(id, { status: what, reservedOrderId: null, reservedUntil: null });
  } catch (e) { to = back("/admin/pets", "error", message(e)); }
  revalidatePath("/", "layout");
  redirect(to);
}

export async function updateOrder(id: string, form: FormData) {
  await requireAdmin();
  const fulfilment = z.enum(["awaiting_payment", "processing", "ready", "out_for_delivery", "completed", "cancelled"]).parse(form.get("fulfilment"));
  const order = await db().getOrder({ id });
  if (!order) redirect("/admin/orders");
  const path = `/admin/orders/${id}`;
  if (["processing", "ready", "out_for_delivery", "completed"].includes(fulfilment) && !order.paidReference) {
    redirect(back(path, "error", "This order has no verified payment, so it can't be fulfilled."));
  }
  if (fulfilment !== order.fulfilment) {
    await db().updateOrder(id, { fulfilment }, `Fulfilment changed to ${fulfilment.replace(/_/g, " ")}.`);
    if (fulfilment === "cancelled") await db().releaseHolds(id);
  }
  redirect(back(path, "done", "Order updated."));
}

async function run(action: () => Promise<unknown>) {
  await requireAdmin();
  let to = back("/admin/categories", "done", "Saved.");
  try { await action(); } catch (e) { to = back("/admin/categories", "error", message(e)); }
  revalidatePath("/", "layout");
  redirect(to);
}

export async function saveCategory(id: string | null, form: FormData) {
  await run(async () => {
    const name = str(form, "name").slice(0, 40), fee = Number(str(form, "deliveryFee") || 0), image = str(form, "image");
    if (!name) throw new Error("Enter a category name.");
    if (!(fee >= 0)) throw new Error("Enter a delivery fee of 0 or more.");
    if (image && !/^(https:\/\/|\/uploads\/)/.test(image)) throw new Error("The image link must start with https://");
    const all = await db().listCategories();
    const existing = all.find((c) => c.id === id);
    if (all.some((c) => c.id !== id && c.name.toLowerCase() === name.toLowerCase())) throw new Error("That category already exists.");
    const file = form.get("photo");
    const uploaded = file instanceof File && file.size ? (await upload([file]))[0] : "";
    // The web address stays the same after a rename, so old links keep working.
    const slug = existing?.slug ?? (all.some((c) => c.slug === slugify(name)) ? `${slugify(name)}-${randomUUID().slice(0, 4)}` : slugify(name));
    await db().saveCategory({
      id: existing?.id ?? `cat-${randomUUID()}`, slug, name, description: str(form, "description").slice(0, 200),
      image: uploaded || image, deliveryFee: Math.round(fee * 100), sortOrder: existing?.sortOrder ?? Math.max(-1, ...all.map((c) => c.sortOrder)) + 1,
    });
  });
}
export async function deleteCategory(id: string) { await run(() => db().deleteCategory(id)); }
export async function saveBreed(categoryId: string, id: string | null, form: FormData) {
  await run(async () => {
    const name = str(form, "name").slice(0, 60);
    if (!name) throw new Error("Enter a breed or species name.");
    await db().saveBreed({ id: id ?? `breed-${randomUUID()}`, categoryId, name });
  });
}
export async function deleteBreed(id: string) { await run(() => db().deleteBreed(id)); }

export async function markOrderSeen(id: string) {
  await requireAdmin();
  await db().markOrderSeen(id);
}
export async function markMessagesSeen(ids: string[]) {
  await requireAdmin();
  await db().markMessagesSeen(z.array(z.string()).max(500).parse(ids));
}
