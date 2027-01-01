import type { Metadata } from "next";
import { commons, PHOTOS } from "@/lib/db/seed";

export const metadata: Metadata = { title: "Photo credits", robots: { index: false } };
export default function Credits() {
  return (
    <div className="wrap max-w-3xl py-12">
      <h1 className="h1">Photo credits</h1>
      <p className="mt-3 text-muted">Sample photos come from Wikimedia Commons. Each link shows the author's licence terms.</p>
      <ul className="mt-6 space-y-2 text-sm">
        {Object.values(PHOTOS).map(([file, author]) => (
          <li key={file}><a className="underline" target="_blank" rel="noreferrer" href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, "_"))}`}>{file}</a>, {author}</li>
        ))}
      </ul>
    </div>
  );
}
