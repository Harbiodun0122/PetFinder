import Link from "next/link";
import { ageLabel, availabilityLabel, genderLabel, money } from "@/lib/format";
import type { PetView } from "@/lib/types";
import { AddToCart } from "./Cart";
import { PetImage } from "./PetImage";

export const badgeStyle = { available: "bg-moss text-forest", reserved: "bg-apricot/30 text-bark", sold: "bg-sand text-muted" } as const;

export function PetCard({ pet, currency, locale }: { pet: PetView; currency: string; locale: string }) {
  return (
    <article className="card group flex flex-col overflow-hidden">
      <Link href={`/pets/${pet.slug}`} tabIndex={-1} aria-hidden className="relative block overflow-hidden">
        <PetImage src={pet.images[0]} alt={`${pet.name}, ${pet.breedName}`} className={`aspect-[4/3] w-full transition-transform duration-300 group-hover:scale-[1.03] ${pet.availability === "sold" ? "grayscale" : ""}`} />
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-2xl font-bold text-pine">{pet.name}</h3>
            <p className="text-sm text-muted">{pet.breedName}</p>
          </div>
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${badgeStyle[pet.availability]}`}>{availabilityLabel[pet.availability]}</span>
        </div>
        <dl className="flex gap-6 text-sm">
          <div><dt className="text-muted">Age</dt><dd className="font-semibold">{ageLabel(pet.birthDate)}</dd></div>
          {pet.gender !== "unknown" && <div><dt className="text-muted">Gender</dt><dd className="font-semibold">{genderLabel[pet.gender]}</dd></div>}
        </dl>
        <p className="mt-auto"><span className="tag">{money(pet.price, currency, locale)}</span></p>
        <div className="flex flex-wrap items-start gap-2 border-t border-line pt-3">
          <Link href={`/pets/${pet.slug}`} className="btn btn-ghost btn-sm" aria-label={`View details for ${pet.name}`}>View details</Link>
          <AddToCart petId={pet.id} name={pet.name} available={pet.availability === "available"} small />
        </div>
      </div>
    </article>
  );
}
export const petGrid = "grid gap-6 sm:grid-cols-2 lg:grid-cols-3";
