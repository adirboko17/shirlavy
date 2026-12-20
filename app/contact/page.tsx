import type { Metadata } from "next";
import { ContactPage } from "@/components/contact";
import "../contact.css";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbSchema, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ path: "/contact", title: "יצירת קשר | שיר לביא אסתטיקה מתקדמת באר שבע", description: "יצירת קשר עם קליניקת שיר לביא בבאר שבע: ייעוץ ובדיקת התאמה לאיפור קבוע, הסרת איפור קבוע וקורסי האקדמיה." });

export default function Page() {
  return <><JsonLd data={breadcrumbSchema([["ראשי", "/"], ["יצירת קשר", "/contact"]])} /><ContactPage /></>;
}
