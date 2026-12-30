import type { MetadataRoute } from "next";
import { SITE_URL, listAllResources } from "@/lib/api";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/resources`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${SITE_URL}/register`, changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}/login`, changeFrequency: "yearly", priority: 0.3 },
  ];
  try {
    const items = await listAllResources({ next: { revalidate: 3600 } });
    for (const r of items) {
      pages.push({
        url: `${SITE_URL}/resources/${r.id}`,
        lastModified: r.updatedAt ? new Date(`${r.updatedAt.replace(" ", "T")}Z`) : undefined,
        changeFrequency: "daily",
        priority: 0.7,
      });
    }
  } catch {
    /* API unreachable: list the static pages only */
  }
  return pages;
}
