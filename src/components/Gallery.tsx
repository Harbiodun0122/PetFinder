"use client";
import { useState } from "react";
import { PetImage } from "./PetImage";

export function Gallery({ images, name }: { images: string[]; name: string }) {
  const [i, setI] = useState(0);
  return (
    <div>
      <PetImage eager src={images[i]} alt={`${name}, photo ${i + 1}`} className="aspect-[4/3] w-full rounded-3xl" />
      {images.length > 1 && (
        <ul className="mt-3 flex gap-3 overflow-x-auto p-1">
          {images.map((src, n) => (
            <li key={src}>
              <button type="button" onClick={() => setI(n)} aria-label={`Show photo ${n + 1}`} aria-pressed={n === i} className={`block overflow-hidden rounded-xl border-2 ${n === i ? "border-forest" : "border-transparent"}`}>
                <PetImage src={src} alt="" className="h-18 w-24" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
