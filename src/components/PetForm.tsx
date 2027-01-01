"use client";
import { useActionState, useState } from "react";
import { savePet } from "@/actions/admin";
import type { FormState } from "@/actions/checkout";
import type { Breed, Category, Pet } from "@/lib/types";
import { Field } from "./Field";
import { PetImage } from "./PetImage";
import { keepForm } from "./useKeepForm";

export function PetForm({ pet, categories, breeds }: { pet: Pet | null; categories: Category[]; breeds: Breed[] }) {
  const [s, action, pending] = useActionState<FormState, FormData>(savePet.bind(null, pet?.id ?? null), {});
  const e = s.errors ?? {};
  const v = (k: keyof Pet) => String(pet?.[k] ?? "");
  const [category, setCategory] = useState(pet?.categoryId ?? categories[0]?.id ?? "");
  const box = "card grid gap-4 p-5 sm:grid-cols-2";

  return (
    <form action={action} onSubmit={keepForm(action)} noValidate className="space-y-5">
      {s.message && <p role="alert" className="notice">{s.message}</p>}
      <input type="hidden" name="originalStatus" value={pet?.status ?? "available"} />
      <div className={box}>
        <Field label="Name" name="name" defaultValue={v("name")} error={e.name} />
        <Field label="Price (₦)" name="price" type="number" min="0" step="0.01" defaultValue={pet ? String(pet.price / 100) : ""} error={e.price} />
        <Field as="select" label="Category" name="categoryId" value={category} onChange={(ev) => setCategory((ev.target as HTMLSelectElement).value)} error={e.categoryId}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Field>
        <Field as="select" key={category} label="Breed or species" name="breedId" defaultValue={v("breedId")} error={e.breedId}>
          <option value="">Choose one</option>
          {breeds.filter((b) => b.categoryId === category).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </Field>
        <Field label="Or create a new breed or species" name="newBreed" optional className="sm:col-span-2" />
        <Field label="Date of birth" name="birthDate" type="date" defaultValue={v("birthDate")} error={e.birthDate} />
        <Field as="select" label="Gender" name="gender" defaultValue={v("gender") || "female"}><option value="female">Female</option><option value="male">Male</option><option value="unknown">Not sexed</option></Field>
        <Field label="Location" name="location" defaultValue={v("location")} error={e.location} className="sm:col-span-2" />
      </div>
      <div className={box}>
        <Field as="textarea" rows={3} label="Description" name="description" defaultValue={v("description")} error={e.description} className="sm:col-span-2" />
        <Field as="textarea" rows={2} label="Temperament and personality" name="temperament" defaultValue={v("temperament")} className="sm:col-span-2" />
        <Field as="textarea" rows={3} label="Health information" name="health" defaultValue={v("health")} error={e.health} />
        <Field as="textarea" rows={3} label="Vaccination information" name="vaccination" optional defaultValue={v("vaccination")} />
        <Field as="textarea" rows={3} label="Feeding and care" name="care" defaultValue={v("care")} />
        <Field as="textarea" rows={3} label="Other details" name="notes" optional defaultValue={v("notes")} />
      </div>
      <fieldset className="card p-5">
        <legend className="sr-only">Photos</legend>
        <h2 className="font-bold text-pine">Photos</h2>
        {!!pet?.images.length && (
          <ul className="mt-3 flex flex-wrap gap-3">{pet.images.map((src, i) => (
            <li key={src} className="w-32 text-xs">
              <PetImage src={src} alt={`Photo ${i + 1}`} className="h-24 w-32 rounded-lg" />
              <label className="mt-1 flex gap-1.5"><input type="checkbox" name="keep" value={src} defaultChecked /> Keep</label>
              <label className="flex gap-1.5"><input type="radio" name="cover" value={src} defaultChecked={i === 0} /> Cover</label>
            </li>
          ))}</ul>
        )}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Upload photos (JPG, PNG or WebP, 5 MB each)" name="photos" type="file" multiple accept="image/jpeg,image/png,image/webp" error={e.photos} />
          <Field as="textarea" rows={2} label="Or paste image links, one per line" name="imageUrls" optional />
        </div>
      </fieldset>
      <div className={box}>
        <Field as="select" label="Availability" name="status" defaultValue={v("status") || "available"}><option value="available">Available</option><option value="sold">Sold</option></Field>
        <Field as="select" label="Listing status" name="publishState" defaultValue={v("publishState") || "draft"}><option value="draft">Draft</option><option value="in_review">Awaiting review</option><option value="published">Published</option></Field>
        <label className="flex gap-3 text-sm sm:col-span-2"><input type="checkbox" name="featured" defaultChecked={pet?.featured} /> Feature on the homepage</label>
        <label className="flex gap-3 rounded-xl bg-moss p-3 text-sm sm:col-span-2">
          <input type="checkbox" name="reviewed" defaultChecked={!!pet?.reviewedAt} aria-invalid={!!e.reviewed} />
          <span>I have reviewed this listing. The business is legally permitted to sell this animal, any permits are held, and the details are accurate.</span>
        </label>
        {e.reviewed && <p className="error sm:col-span-2">{e.reviewed}</p>}
      </div>
      <button className="btn btn-primary" disabled={pending}>{pending ? "Saving…" : "Save pet"}</button>
    </form>
  );
}
