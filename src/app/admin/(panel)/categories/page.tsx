import { deleteBreed, deleteCategory, saveBreed, saveCategory } from "@/actions/admin";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { requireAdmin } from "@/lib/auth";
import { getBreeds, getCategories } from "@/lib/catalog";
import type { Category } from "@/lib/types";

function CategoryForm({ c }: { c?: Category }) {
  const id = c?.id ?? "new";
  const field = (name: string, label: string, value: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block" htmlFor={`${id}-${name}`}><span className="label">{label}</span><input id={`${id}-${name}`} name={name} defaultValue={value} className="field" {...extra} /></label>
  );
  return (
    <form action={saveCategory.bind(null, c?.id ?? null)} className="grid gap-3 sm:grid-cols-2">
      {field("name", "Category name", c?.name ?? "", { required: true })}
      {field("deliveryFee", "Delivery fee (₦)", c ? String(c.deliveryFee / 100) : "0", { type: "number", min: 0 })}
      {field("description", "Short description", c?.description ?? "")}
      {field("image", "Image link", c?.image ?? "")}
      {field("photo", "Or upload an image", "", { type: "file", accept: "image/jpeg,image/png,image/webp" })}
      <div className="self-end"><SubmitButton>{c ? "Save category" : "Add category"}</SubmitButton></div>
    </form>
  );
}

export default async function Categories({ searchParams }: { searchParams: Promise<{ done?: string; error?: string }> }) {
  await requireAdmin();
  const [categories, breeds] = await Promise.all([getCategories(), getBreeds()]);
  return (
    <div className="max-w-3xl">
      <Flash {...await searchParams} />
      <h1 className="h2 mb-6">Categories and breeds</h1>
      <div className="space-y-3">
        {categories.map((c) => (
          <details key={c.id} className="card p-4">
            <summary className="font-bold text-pine">{c.name} <span className="font-normal text-muted">({breeds.filter((b) => b.categoryId === c.id).length} breeds or species)</span></summary>
            <div className="mt-4"><CategoryForm c={c} /></div>
            <h2 className="mt-6 mb-2 font-bold">Breeds and species</h2>
            <ul className="space-y-2">{breeds.filter((b) => b.categoryId === c.id).map((b) => (
              <li key={`${b.id}${b.name}`} className="flex gap-2">
                <form action={saveBreed.bind(null, c.id, b.id)} className="flex flex-1 gap-2"><input name="name" aria-label={`Name of ${b.name}`} defaultValue={b.name} className="field" /><SubmitButton className="btn btn-ghost btn-sm">Rename</SubmitButton></form>
                <form action={deleteBreed.bind(null, b.id)}><SubmitButton className="btn btn-ghost btn-sm !text-red-700" confirm={`Delete ${b.name}?`}>Delete</SubmitButton></form>
              </li>
            ))}</ul>
            <form action={saveBreed.bind(null, c.id, null)} className="mt-3 flex gap-2"><input name="name" aria-label={`New breed or species in ${c.name}`} placeholder="New breed or species" className="field" /><SubmitButton className="btn btn-primary btn-sm">Add</SubmitButton></form>
            <form action={deleteCategory.bind(null, c.id)} className="mt-5 border-t border-line pt-3"><SubmitButton className="btn btn-ghost btn-sm !text-red-700" confirm={`Delete the ${c.name} category and its breeds?`}>Delete category</SubmitButton></form>
          </details>
        ))}
      </div>
      <section className="card mt-6 p-5"><h2 className="mb-3 text-lg font-bold text-pine">New category</h2><CategoryForm /></section>
    </div>
  );
}
