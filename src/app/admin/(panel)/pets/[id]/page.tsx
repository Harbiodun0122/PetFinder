import { notFound } from "next/navigation";
import { Flash } from "@/components/Flash";
import { PetForm } from "@/components/PetForm";
import { requireAdmin } from "@/lib/auth";
import { getBreeds, getCategories } from "@/lib/catalog";
import { db } from "@/lib/db";

export default async function EditPet({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string }> }) {
  await requireAdmin();
  const [pet, categories, breeds] = await Promise.all([db().getPet((await params).id), getCategories(), getBreeds()]);
  if (!pet) notFound();
  const { done } = await searchParams;
  return (
    <div className="max-w-3xl">
      <Flash done={done} />
      <h1 className="h2 mb-6">Edit {pet.name}</h1>
      {/* Remount when stored data changes so fields show the latest. */}
      <PetForm key={JSON.stringify(pet)} pet={pet} categories={categories} breeds={breeds} />
    </div>
  );
}
