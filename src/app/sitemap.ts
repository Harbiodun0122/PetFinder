import type { MetadataRoute } from "next";
import { getPublicPets } from "@/lib/catalog";
import { getConfig } from "@/lib/config";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { siteUrl } = getConfig();
  return [
    ...["", "/shop", "/about", "/contact", "/privacy", "/terms"].map((p) => ({ url: `${siteUrl}${p}` })),
    ...(await getPublicPets()).map((p) => ({ url: `${siteUrl}/pets/${p.slug}` })),
  ];
}
