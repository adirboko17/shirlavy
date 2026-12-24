import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "@/lib/data";

export const BUSINESS_ID = `${SITE_URL}/#business`;

export function truncateDescription(text: string, max = 155) {
  const clean = text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 80 ? lastSpace : max - 1).trim()}…`;
}

export function pageMetadata({
  path,
  title,
  description,
  image,
  type = "website",
}: {
  path: string;
  title: string;
  description: string;
  image?: string;
  type?: "website" | "article";
}): Metadata {
  const url = `${SITE_URL}${path}`;
  const desc = truncateDescription(description);
  return {
    title: { absolute: title },
    description: desc,
    alternates: { canonical: url },
    openGraph: {
      type,
      locale: "he_IL",
      url,
      siteName: SITE_NAME,
      title,
      description: desc,
      ...(image ? { images: [{ url: image, alt: title }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description: desc,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export function breadcrumbSchema(items: readonly (readonly [string, string])[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: `${SITE_URL}${path}`,
    })),
  };
}

export function serviceSchema({
  name,
  serviceType,
  description,
  path,
}: {
  name: string;
  serviceType: string;
  description: string;
  path: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    serviceType,
    description,
    url: `${SITE_URL}${path}`,
    provider: { "@id": BUSINESS_ID },
    areaServed: { "@type": "City", name: "באר שבע" },
    inLanguage: "he",
  };
}

export function faqSchema(items: readonly { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: "he",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function articleSchema({
  headline,
  description,
  path,
  image,
  datePublished,
  dateModified,
  keywords,
}: {
  headline: string;
  description: string;
  path: string;
  image?: string;
  datePublished: string;
  dateModified: string;
  keywords?: string;
}) {
  const url = `${SITE_URL}${path}`;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline,
    description,
    inLanguage: "he",
    mainEntityOfPage: url,
    url,
    datePublished,
    dateModified,
    ...(image ? { image: `${SITE_URL}${image}` } : {}),
    ...(keywords ? { keywords } : {}),
    author: {
      "@type": "Person",
      name: "שיר לביא",
      url: `${SITE_URL}/about`,
    },
    publisher: { "@id": BUSINESS_ID },
  };
}
