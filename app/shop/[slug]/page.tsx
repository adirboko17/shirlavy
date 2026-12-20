import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ProductPage } from "@/components/product";
import { findShopProduct, productPath } from "@/lib/shop-model";
import { loadShop } from "@/lib/storely";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbSchema, pageMetadata, truncateDescription } from "@/lib/seo";
import { SITE_URL } from "@/lib/data";

type PageProps = { params: Promise<{ slug: string }> };

async function loadProduct(slug: string) {
  const shop = await loadShop((await headers()).get("host"));
  return { shop, product: findShopProduct(shop.products, slug) };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { shop, product } = await loadProduct(slug);
  if (!product) return { title: "מוצר | SHIR LAVY" };
  const path = productPath(product, shop.products);
  return pageMetadata({
    path,
    title: `${product.name} | SHIR LAVY`,
    description: truncateDescription(`${product.name} מבית SHIR LAVY. ${product.short.trim()}`),
    image: product.images[0],
  });
}

function productSchema(shop: Awaited<ReturnType<typeof loadShop>>, product: NonNullable<Awaited<ReturnType<typeof loadProduct>>["product"]>) {
  const path = productPath(product, shop.products);
  const prices = product.variants.map((variant) => variant.price);
  const available = product.variants.some((variant) => variant.stock === null || variant.stock > 0);
  const availability = available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";
  const offers = prices.length > 1 && Math.min(...prices) !== Math.max(...prices)
    ? {
        "@type": "AggregateOffer",
        priceCurrency: shop.currency,
        lowPrice: Math.min(...prices),
        highPrice: Math.max(...prices),
        offerCount: prices.length,
        availability,
        url: `${SITE_URL}${path}`,
      }
    : {
        "@type": "Offer",
        priceCurrency: shop.currency,
        price: product.price,
        availability,
        url: `${SITE_URL}${path}`,
      };
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: truncateDescription(product.description || product.short, 500),
    image: product.images,
    sku: product.variants.find((variant) => variant.sku)?.sku || product.id,
    category: product.catName || undefined,
    brand: { "@type": "Brand", name: "SHIR LAVY" },
    url: `${SITE_URL}${path}`,
    offers,
  };
}

export default async function Page({ params }: PageProps) {
  const { slug } = await params;
  const { shop, product } = await loadProduct(slug);
  if (!product) notFound();
  return <><JsonLd data={breadcrumbSchema([["ראשי", "/"], ["החנות", "/shop"], [product.name, productPath(product, shop.products)]])} /><JsonLd data={productSchema(shop, product)} /><ProductPage /></>;
}
