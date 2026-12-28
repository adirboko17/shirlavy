import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ProductPage } from "@/components/product";
import { findShopProduct, productPath } from "@/lib/shop-model";
import { productSeo } from "@/lib/product-seo";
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
  const seo = productSeo(product);
  return pageMetadata({
    path,
    title: seo?.title ?? `${product.name} | SHIR LAVY`,
    description: truncateDescription(seo?.description ?? `${product.name} מבית SHIR LAVY. ${product.short.trim()}`),
    image: product.images[0],
  });
}

// Google product taxonomy paths (schema.org `category` must use a standard
// taxonomy value; the free-text Hebrew store labels were flagged as invalid
// in Search Console's merchant listings report).
const GOOGLE_CATEGORY_BY_CAT: Record<string, string> = {
  "מחטים": "Business & Industrial > Piercing & Tattooing > Tattooing Supplies > Tattooing Needles",
  "פיגמנטים": "Business & Industrial > Piercing & Tattooing > Tattooing Supplies > Tattooing Inks",
};
const DEFAULT_GOOGLE_CATEGORY = "Business & Industrial > Piercing & Tattooing > Tattooing Supplies";

function productSchema(shop: Awaited<ReturnType<typeof loadShop>>, product: NonNullable<Awaited<ReturnType<typeof loadProduct>>["product"]>) {
  const path = productPath(product, shop.products);
  const prices = product.variants.map((variant) => variant.price);
  const available = product.variants.some((variant) => variant.stock === null || variant.stock > 0);
  const availability = available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";
  // Store-wide terms, matching the published policies (/policies/shipping,
  // /policies/return): home delivery anywhere in Israel for the store's
  // delivery rate, total delivery time up to 5 business days; returns by mail
  // within 14 days of delivery, at the customer's responsibility.
  const deliveryMethod = shop.shipping.find((method) => method.price > 0) ?? shop.shipping[0];
  const shippingDetails = {
    "@type": "OfferShippingDetails",
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "IL" },
    shippingRate: { "@type": "MonetaryAmount", value: deliveryMethod?.price ?? 29, currency: shop.currency },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
      transitTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 4, unitCode: "DAY" },
    },
  };
  const hasMerchantReturnPolicy = {
    "@type": "MerchantReturnPolicy",
    applicableCountry: "IL",
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: 14,
    returnMethod: "https://schema.org/ReturnByMail",
    returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
    merchantReturnLink: `${SITE_URL}/policies/return`,
  };
  const offers = prices.length > 1 && Math.min(...prices) !== Math.max(...prices)
    ? {
        "@type": "AggregateOffer",
        priceCurrency: shop.currency,
        lowPrice: Math.min(...prices),
        highPrice: Math.max(...prices),
        offerCount: prices.length,
        availability,
        url: `${SITE_URL}${path}`,
        shippingDetails,
        hasMerchantReturnPolicy,
      }
    : {
        "@type": "Offer",
        priceCurrency: shop.currency,
        price: product.price,
        availability,
        url: `${SITE_URL}${path}`,
        shippingDetails,
        hasMerchantReturnPolicy,
      };
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: truncateDescription(product.description || product.short, 500),
    image: product.images,
    sku: product.variants.find((variant) => variant.sku)?.sku || product.id,
    category: GOOGLE_CATEGORY_BY_CAT[product.catName] || DEFAULT_GOOGLE_CATEGORY,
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
