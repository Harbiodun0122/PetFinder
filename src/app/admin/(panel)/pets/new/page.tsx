import { PetForm } from "@/components/PetForm";
import { requireAdmin } from "@/lib/auth";
import { getBreeds, getCategories } from "@/lib/catalog";

export default async function NewPet() {
  await requireAdmin();
  const [categories, breeds] = await Promise.all([getCategories(), getBreeds()]);
  return <div className="max-w-3xl"><h1 className="h2 mb-6">Add pet</h1><PetForm pet={null} categories={categories} breeds={breeds} /></div>;
}
