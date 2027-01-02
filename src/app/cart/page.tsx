import { ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RemoveFromCart } from "@/components/Cart";
import { PetImage } from "@/components/PetImage";
import { currentAccount } from "@/lib/account";
import { readCart } from "@/lib/cart";
import { getPublicPets } from "@/lib/catalog";
import { getConfig } from "@/lib/config";
import { money } from "@/lib/format";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default async function CartPage() {
  if (!(await currentAccount())) redirect("/login?next=/cart");
  const [ids, all] = await Promise.all([readCart(), getPublicPets()]);
  const { currency, locale } = getConfig();
  const items = ids.map((id) => ({ id, pet: all.find((p) => p.id === id) }));
  const ready = items.filter((i) => i.pet?.availability === "available");
  const blocked = items.length - ready.length;
  const total = ready.reduce((s, i) => s + i.pet!.price, 0);

  if (!items.length) {
    return (
      <div className="wrap py-20 text-center">
        <ShoppingBag aria-hidden className="mx-auto size-12 text-amber" />
        <h1 className="h1 mt-4">Your cart is empty</h1>
        <p className="mt-2 text-muted">When you find a pet you'd like to bring home, add them here.</p>
        <Link href="/shop" className="btn btn-primary mt-6">Browse pets</Link>
      </div>
    );
  }
  return (
    <div className="wrap py-10">
      <h1 className="h1">Your cart</h1>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1.8fr_1fr]">
        <ul className="space-y-4">
          {items.map(({ id, pet }) => (
            <li key={id} className="card flex gap-4 p-4">
              <PetImage src={pet?.images[0]} alt={pet?.name ?? "Removed listing"} className="size-24 shrink-0 rounded-xl sm:size-28" />
              <div className="flex min-w-0 flex-1 flex-col">
                {pet ? <Link href={`/pets/${pet.slug}`} className="font-display text-xl font-bold text-pine">{pet.name}</Link> : <span className="font-semibold">This listing was removed</span>}
                <span className="text-sm text-muted">{pet?.breedName}</span>
                {pet && pet.availability !== "available" && <span role="alert" className="error">No longer available. Remove it to continue.</span>}
                <span className="mt-auto flex flex-wrap items-center justify-between gap-2">
                  <RemoveFromCart petId={id} name={pet?.name ?? "this listing"} />
                  {pet && <span className="font-bold">{money(pet.price, currency, locale)}</span>}
                </span>
              </div>
            </li>
          ))}
        </ul>
        <div className="card p-6">
          <h2 className="text-xl font-bold text-pine">Summary</h2>
          <p className="mt-4 flex justify-between text-lg"><span>Total</span><strong data-testid="cart-total">{money(total, currency, locale)}</strong></p>
          <p className="mt-1 text-sm text-muted">Delivery fees, if any, are added at checkout.</p>
          {blocked ? <button disabled className="btn btn-accent mt-5 w-full">Proceed to checkout</button> : <Link href="/checkout" className="btn btn-accent mt-5 w-full">Proceed to checkout</Link>}
          <Link href="/shop" className="btn btn-ghost mt-3 w-full">Continue shopping</Link>
        </div>
      </div>
    </div>
  );
}
