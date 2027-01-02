"use client";
import { Lock } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { checkout, type FormState } from "@/actions/checkout";
import { money } from "@/lib/format";
import { Field } from "./Field";
import { keepForm } from "./useKeepForm";

const STATES = ["Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT (Abuja)", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara"];

interface Props {
  account: { fullName: string; email: string };
  items: { id: string; name: string; breed: string; price: number }[];
  deliveryFee: number; delivery: boolean; collection: boolean; collectionAddress: string;
  currency: string; locale: string; provider: string | null;
}

export function CheckoutForm(p: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(checkout, {});
  const [method, setMethod] = useState(p.delivery ? "delivery" : "collection");
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); }, [state]);
  const e = state.errors ?? {}, v = state.values ?? {};
  const subtotal = p.items.reduce((s, i) => s + i.price, 0);
  const fee = method === "delivery" ? p.deliveryFee : 0;
  const m = (n: number) => money(n, p.currency, p.locale);
  const legend = "mb-4 font-display text-xl font-bold text-pine";

  return (
    <form ref={form} action={action} onSubmit={keepForm(action)} noValidate className="mt-8 grid items-start gap-8 lg:grid-cols-[1.6fr_1fr]">
      <div className="space-y-6">
        {state.message && <p role="alert" className="notice">{state.message}</p>}
        <fieldset className="card p-6">
          <legend className="sr-only">Your details</legend>
          <h2 className={legend} aria-hidden>Your details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" name="fullName" autoComplete="name" required defaultValue={v.fullName ?? p.account.fullName} error={e.fullName} className="sm:col-span-2" />
            <Field label="Email address" name="email" type="email" autoComplete="email" required defaultValue={v.email ?? p.account.email} error={e.email} />
            <Field label="Phone number" name="phone" type="tel" autoComplete="tel" required defaultValue={v.phone} error={e.phone} />
          </div>
        </fieldset>
        <fieldset className="card p-6">
          <legend className="sr-only">Delivery or collection</legend>
          <h2 className={legend} aria-hidden>Delivery or collection</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {([["delivery", "Home delivery", p.delivery, p.deliveryFee ? m(p.deliveryFee) : "Free"], ["collection", "Collect from us", p.collection, "Free"]] as const).filter((o) => o[2]).map(([value, label, , cost]) => (
              <label key={value} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${method === value ? "border-forest bg-moss" : "border-line"}`}>
                <input type="radio" name="method" value={value} checked={method === value} onChange={() => setMethod(value)} className="accent-forest" />
                <span><span className="block font-semibold">{label}</span><span className="text-sm text-muted">{cost}</span></span>
              </label>
            ))}
          </div>
          {method === "delivery" ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Delivery address" name="address" autoComplete="street-address" required defaultValue={v.address} error={e.address} className="sm:col-span-2" />
              <Field label="City" name="city" autoComplete="address-level2" required defaultValue={v.city} error={e.city} />
              <Field as="select" label="State" name="state" required defaultValue={v.state ?? ""} error={e.state}>
                <option value="">Choose a state</option>{STATES.map((s) => <option key={s}>{s}</option>)}
              </Field>
            </div>
          ) : <p className="mt-4 text-sm">Collect from: <strong>{p.collectionAddress}</strong></p>}
          <Field as="textarea" label="Delivery instructions" name="instructions" optional rows={3} defaultValue={v.instructions} error={e.instructions} className="mt-4" />
        </fieldset>
      </div>
      <div className="card p-6 lg:sticky lg:top-24">
        <h2 className={legend}>Order summary</h2>
        <ul className="divide-y divide-line text-sm">
          {p.items.map((i) => <li key={i.id} className="flex justify-between gap-3 py-2.5"><span><strong>{i.name}</strong><br /><span className="text-muted">{i.breed}</span></span><span>{m(i.price)}</span></li>)}
        </ul>
        <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{m(subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Delivery fee</dt><dd>{m(fee)}</dd></div>
          <div className="flex justify-between pt-2 text-lg font-bold"><dt>Total payable</dt><dd data-testid="checkout-total">{m(subtotal + fee)}</dd></div>
        </dl>
        <label className="mt-5 flex gap-3 text-sm">
          <input type="checkbox" name="agree" defaultChecked={v.agree === "on"} aria-invalid={!!e.agree} className="mt-1 size-4 accent-forest" />
          <span>I can care for {p.items.length === 1 ? "this animal" : "these animals"} properly and I accept the <Link href="/terms" target="_blank" className="underline">terms</Link>.</span>
        </label>
        {e.agree && <p className="error">{e.agree}</p>}
        <h3 className="mt-5 flex items-center gap-2 font-bold text-pine"><Lock aria-hidden className="size-4" />Payment</h3>
        <p className="mt-1 text-sm text-muted">
          {p.provider ? `You'll pay on ${p.provider === "paystack" ? "Paystack" : "Flutterwave"}'s secure page. We never see or store your card details.`
            : "Online payment isn't switched on yet. Placing the order holds your pet for 30 minutes, and you won't be charged."}
        </p>
        <button className="btn btn-accent mt-4 w-full" disabled={pending}>{pending ? "Please wait…" : p.provider ? `Pay ${m(subtotal + fee)}` : "Place order"}</button>
      </div>
    </form>
  );
}
