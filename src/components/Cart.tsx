"use client";
import { Check, ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState, useTransition } from "react";
import { addToCart, removeFromCart } from "@/actions/cart";

const Ctx = createContext<{ ids: string[]; setIds: (v: string[]) => void }>({ ids: [], setIds: () => {} });
export const useCart = () => useContext(Ctx);

export function CartProvider({ initial, children }: { initial: string[]; children: React.ReactNode }) {
  const [ids, setIds] = useState(initial);
  const key = initial.join();
  // Follow the server when it changes the cart, e.g. after checkout.
  useEffect(() => { setIds(key ? key.split(",") : []); }, [key]);
  return <Ctx.Provider value={{ ids, setIds }}>{children}</Ctx.Provider>;
}

export function AddToCart({ petId, name, available, small }: { petId: string; name: string; available: boolean; small?: boolean }) {
  const { ids, setIds } = useCart();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const size = small ? "btn-sm" : "";
  const router = useRouter();
  const path = usePathname();
  if (!available) return null;
  if (ids.includes(petId)) {
    return <Link href="/cart" className={`btn btn-ghost ${size}`}><Check aria-hidden className="size-4" />In cart</Link>;
  }
  return (
    <div className="flex flex-col gap-1">
      <button type="button" disabled={pending} className={`btn btn-primary ${size}`} aria-label={`Add ${name} to cart`}
        onClick={() => start(async () => {
          try {
            const r = await addToCart(petId);
            // Not signed in: create an account, then come back with this pet in the cart.
            if (r.signIn) { router.push(`/signup?${new URLSearchParams({ next: path + window.location.search, add: petId })}`); return; }
            setIds(r.ids); setError(r.error ?? "");
          }
          catch { setError("Couldn't update your cart. Try again."); }
        })}>
        <ShoppingBag aria-hidden className="size-4" />{pending ? "Adding…" : "Add to cart"}
      </button>
      {error && <p role="alert" className="error">{error}</p>}
    </div>
  );
}

export function RemoveFromCart({ petId, name }: { petId: string; name: string }) {
  const { setIds } = useCart();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-muted hover:text-red-700"
      aria-label={`Remove ${name} from cart`}
      onClick={() => start(async () => { setIds((await removeFromCart(petId)).ids); router.refresh(); })}>
      <Trash2 aria-hidden className="size-4" />{pending ? "Removing…" : "Remove"}
    </button>
  );
}
