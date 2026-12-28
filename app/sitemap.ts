import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/data";
import { loadShop } from "@/lib/storely";
import { productPath } from "@/lib/shop-model";
import { ARTICLES } from "@/lib/articles";

// Static pages were updated on 2026-12-20 (metadata/schema/performance pass).
const STATIC_PAGES: { path: string; lastModified: string; priority: number }[] = [
  { path: "", lastModified: "2026-12-20", priority: 1 },
  { path: "/about", lastModified: "2026-12-20", priority: 0.8 },
  { path: "/brows", lastModified: "2026-12-20", priority: 0.9 },
  { path: "/brows-landing", lastModified: "2026-12-22", priority: 0.9 },
  // /laser-landing added 2026-12-28 (Noam's per-page decision): it is the only
  // page carrying laser prices, a distinct price intent. /rf-landing and
  // /academy-landing stay out on purpose: they carry noindex (see the landing
  // pages' HTML) so organic intent consolidates on the service pages.
  { path: "/laser-landing", lastModified: "2026-12-28", priority: 0.9 },
  { path: "/removal", lastModified: "2026-12-20", priority: 0.9 },
  { path: "/aesthetics", lastModified: "2026-12-20", priority: 0.7 },
  { path: "/laser-hair-removal", lastModified: "2026-12-20", priority: 0.9 },
  { path: "/rf-face", lastModified: "2026-12-20", priority: 0.9 },
  { path: "/rf-body", lastModified: "2026-12-20", priority: 0.9 },
  { path: "/microblading", lastModified: "2026-12-20", priority: 0.9 },
  { path: "/lumera", lastModified: "2026-12-20", priority: 0.9 },
  { path: "/revera", lastModified: "2026-12-20", priority: 0.9 },
  { path: "/academy", lastModified: "2026-12-20", priority: 0.9 },
  { path: "/shop", lastModified: "2026-12-20", priority: 0.8 },
  { path: "/articles", lastModified: "2026-12-20", priority: 0.8 },
  { path: "/contact", lastModified: "2026-12-20", priority: 0.7 },
  { path: "/policies/privacy", lastModified: "2026-12-20", priority: 0.3 },
  { path: "/policies/terms", lastModified: "2026-12-20", priority: 0.3 },
  { path: "/policies/shipping", lastModified: "2026-12-20", priority: 0.3 },
  { path: "/policies/return", lastModified: "2026-12-20", priority: 0.3 },
  { path: "/policies/accessibility", lastModified: "2026-12-20", priority: 0.3 },
  { path: "/policies/cookies", lastModified: "2026-12-20", priority: 0.3 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const shop = await loadShop("www.shirlavy.co.il");
  const entries: MetadataRoute.Sitemap = STATIC_PAGES.map((page) => ({
    url: `${SITE_URL}${page.path}`,
    lastModified: new Date(page.lastModified),
    changeFrequency: page.path === "" ? "weekly" : "monthly",
    priority: page.priority,
  }));
  for (const article of ARTICLES) {
    entries.push({
      url: `${SITE_URL}/articles/${article.slug}`,
      lastModified: new Date(article.dateModified),
      changeFrequency: "monthly",
      priority: 0.8,
    });
  }
  // Product last-modified dates are not exposed by the store API; omit rather than fabricate.
  for (const product of shop.products) {
    entries.push({
      url: `${SITE_URL}${productPath(product, shop.products)}`,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }
  if (shop.events.length > 0) {
    entries.push({ url: `${SITE_URL}/events`, changeFrequency: "weekly", priority: 0.6 });
    for (const event of shop.events) {
      entries.push({ url: `${SITE_URL}/events/${event.slug}`, changeFrequency: "weekly", priority: 0.6 });
    }
  }
  return entries;
}
