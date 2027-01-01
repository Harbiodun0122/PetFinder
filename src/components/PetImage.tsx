"use client";
import { PawPrint } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** A photo that falls back to a labelled placeholder if it can't load. */
export function PetImage({ src, alt, className = "", eager = false }: { src?: string; alt: string; className?: string; eager?: boolean }) {
  const ref = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    // The error may have fired before React attached its handler.
    if (ref.current?.complete && ref.current.naturalWidth === 0) setFailed(src ?? "");
  }, [src]);
  if (!src || failed === src) {
    return (
      <span role="img" aria-label={alt} className={`flex flex-col items-center justify-center gap-2 overflow-hidden bg-sand p-2 text-center text-bark/70 ${className}`}>
        <PawPrint aria-hidden className="size-8" />
        <span className="line-clamp-2 text-xs">{alt}</span>
      </span>
    );
  }
  // Plain <img>: sources can be any storage host the owner configures.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} src={src} alt={alt} loading={eager ? "eager" : "lazy"} onError={() => setFailed(src)} className={`object-cover ${className}`} />;
}
