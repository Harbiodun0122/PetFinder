import { readFile } from "node:fs/promises";
import path from "node:path";

/** Serves photos uploaded while using the local store. */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const match = /^[0-9a-f-]{36}\.(jpg|png|webp)$/.exec(name);
  if (!match) return new Response("Not found", { status: 404 });
  try {
    const dir = process.env.PETFINDER_DATA_DIR || path.join(process.cwd(), ".data");
    const bytes = await readFile(path.join(/* turbopackIgnore: true */ dir, "uploads", name));
    const type = match[1] === "jpg" ? "image/jpeg" : `image/${match[1]}`;
    return new Response(new Uint8Array(bytes), { headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
