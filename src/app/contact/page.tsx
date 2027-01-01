import { Clock, Mail, MapPin, Phone } from "lucide-react";
import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { getPublicPets } from "@/lib/catalog";
import { getConfig } from "@/lib/config";

export const metadata: Metadata = { title: "Contact", description: "Ask us about a pet, a visit or your order." };

export default async function Contact({ searchParams }: { searchParams: Promise<{ pet?: string }> }) {
  const slug = (await searchParams).pet;
  const pet = slug ? (await getPublicPets()).find((p) => p.slug === slug) : undefined;
  const c = getConfig();
  return (
    <div className="wrap grid items-start gap-10 py-12 lg:grid-cols-[1fr_1.3fr]">
      <div>
        <h1 className="h1">{pet ? `Ask about ${pet.name}` : "Contact us"}</h1>
        <p className="mt-3 text-muted">Ask about a pet, arrange a visit, or tell us what kind of home you can offer.</p>
        <ul className="mt-8 space-y-4">
          {[[MapPin, c.address], [Phone, c.phone], [Mail, c.email], [Clock, c.hours]].map(([Icon, value]) => {
            const I = Icon as typeof MapPin;
            return <li key={value as string} className="flex gap-3"><I aria-hidden className="size-5 text-amber" />{value as string}</li>;
          })}
        </ul>
      </div>
      <ContactForm petName={pet ? `${pet.name} (${pet.breedName})` : ""} initialBody={pet ? `Hello, I'd like to know more about ${pet.name}, the ${pet.breedName}.` : ""} />
    </div>
  );
}
