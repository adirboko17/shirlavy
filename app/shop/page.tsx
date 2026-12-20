import type { Metadata } from "next";
import { ShopPage } from "@/components/shop";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbSchema, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ path: "/shop", title: "חנות מוצרי איפור קבוע מקצועיים | SHIR LAVY", description: "חנות SHIR LAVY למוצרי איפור קבוע מקצועיים: מחטים, פיגמנטים, כלי עבודה ומוצרי טיפוח לנשות מקצוע ולתלמידות." });

export default function Page() {
  return <><JsonLd data={breadcrumbSchema([["ראשי", "/"], ["החנות", "/shop"]])} /><ShopPage /></>;
}
