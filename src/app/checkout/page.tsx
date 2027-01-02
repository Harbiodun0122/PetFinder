import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/CheckoutForm";
import { currentAccount } from "@/lib/account";
import { readCart } from "@/lib/cart";
import { getCategories, getPublicPets } from "@/lib/catalog";
import { getConfig } from "@/lib/config";
import { deliveryFeeFor } from "@/lib/orders";
import { activeProvider } from "@/lib/payments";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function Checkout() {
  const account = await currentAccount();
  if (!account) redirect("/login?next=/checkout");
  const [ids, all, categories] = await Promise.all([readCart(), getPublicPets(), getCategories()]);
  const pets = ids.map((id) => all.find((p) => p.id === id));
  // The cart page explains anything that's missing or taken.
  if (!ids.length || pets.some((p) => p?.availability !== "available")) redirect("/cart");
  const chosen = pets.map((p) => p!);
  const c = getConfig();
  return (
    <div className="wrap py-10">
      <h1 className="h1">Checkout</h1>
      <CheckoutForm account={{ fullName: account.fullName, email: account.email }} items={chosen.map((p) => ({ id: p.id, name: p.name, breed: p.breedName, price: p.price }))}
        deliveryFee={deliveryFeeFor(chosen, categories)} delivery={c.delivery} collection={c.collection} collectionAddress={c.collectionAddress}
        currency={c.currency} locale={c.locale} provider={activeProvider()?.id ?? null} />
    </div>
  );
}
