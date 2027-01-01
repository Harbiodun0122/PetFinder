import Link from "next/link";
import { petAction } from "@/actions/admin";
import { Flash } from "@/components/Flash";
import { PetImage } from "@/components/PetImage";
import { SubmitButton } from "@/components/SubmitButton";
import { requireAdmin } from "@/lib/auth";
import { getAllPets } from "@/lib/catalog";
import { availabilityLabel, money } from "@/lib/format";

const STATE = { draft: "Draft", in_review: "Awaiting review", published: "Published" };

export default async function Pets({ searchParams }: { searchParams: Promise<{ done?: string; error?: string }> }) {
  await requireAdmin();
  const pets = (await getAllPets()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const small = "btn btn-ghost btn-sm";
  return (
    <>
      <Flash {...await searchParams} />
      <div className="mb-6 flex items-center justify-between"><h1 className="h2">Pets</h1><Link href="/admin/pets/new" className="btn btn-accent">Add pet</Link></div>
      {!pets.length && <p className="card p-6 text-muted">No pets yet. Add your first one.</p>}
      <ul className="space-y-3">{pets.map((p) => (
        <li key={p.id} className="card flex flex-wrap items-center gap-4 p-3">
          <PetImage src={p.images[0]} alt={p.name} className="size-16 rounded-lg" />
          <div className="min-w-48 flex-1">
            <p className="font-bold">{p.name} <span className="font-normal text-muted">· {p.breedName}</span></p>
            <p className="text-sm text-muted">{money(p.price)} · {availabilityLabel[p.availability]} · {STATE[p.publishState]}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/admin/pets/${p.id}`} className={small} aria-label={`Edit ${p.name}`}>{p.publishState === "in_review" ? "Review" : "Edit"}</Link>
            <form action={petAction.bind(null, p.id, p.status === "sold" ? "available" : "sold")}>
              <SubmitButton className={small} confirm={p.status === "sold" ? `List ${p.name} as available again?` : `Mark ${p.name} as sold?`}>{p.status === "sold" ? "Mark available" : "Mark sold"}</SubmitButton>
            </form>
            {p.publishState === "published" && <form action={petAction.bind(null, p.id, "unpublish")}><SubmitButton className={small}>Unpublish</SubmitButton></form>}
            <form action={petAction.bind(null, p.id, "delete")}><SubmitButton className={`${small} !text-red-700`} confirm={`Delete ${p.name} permanently?`}>Delete</SubmitButton></form>
          </div>
        </li>
      ))}</ul>
    </>
  );
}
