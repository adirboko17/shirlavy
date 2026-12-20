import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/data";
import { loadShop } from "@/lib/storely";

const STATIC_PATHS = [
  "",
  "/about",
  "/brows",
  "/removal",
  "/aesthetics",
  "/medical-aesthetics",
  "/academy",
  "/shop",
  "/contact",
  "/policies/privacy",
  "/policies/terms",
  "/policies/shipping",
  "/policies/return",
  "/policies/accessibility",
  "/policies/cookies",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const shop = await loadShop("www.shirlavy.co.il");
  const now = new Date();
  const entries: MetadataRoute.Sitemap = STATIC_PATHS.map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.8,
  }));
  for (const product of shop.products) {
    if (!product.handle) continue;
    entries.push({
      url: `${SITE_URL}/shop/${encodeURIComponent(product.handle)}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }
  return entries;
}
