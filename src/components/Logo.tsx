import { PawPrint } from "lucide-react";
export function Logo({ name, light }: { name: string; light?: boolean }) {
  return (
    <span className={`flex items-center gap-2 font-display text-xl font-bold ${light ? "text-cream" : "text-pine"}`}>
      <span className="grid size-9 place-items-center rounded-full bg-forest text-apricot ring-1 ring-cream/20"><PawPrint aria-hidden className="size-5" /></span>
      {name}
    </span>
  );
}
