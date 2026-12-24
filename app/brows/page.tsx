import type { Metadata } from "next";
import { BrowsPage } from "@/components/brows";
import "../treatments.css";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbSchema, faqSchema, pageMetadata, serviceSchema } from "@/lib/seo";
import { BROWS_FAQ } from "@/lib/faq";

export const metadata: Metadata = pageMetadata({ path: "/brows", title: "מיקרובליידינג ואיפור קבוע לגבות בבאר שבע | שיר לביא", description: "מיקרובליידינג, הצללת פודרה ושיטה משולבת לאיפור קבוע לגבות בבאר שבע, בהתאמה למבנה הפנים, לעור ולגבה הטבעית." });

export default function Page() {
  return <><JsonLd data={breadcrumbSchema([["ראשי", "/"], ["טיפולי גבות", "/brows"]])} /><JsonLd data={serviceSchema({ name: "איפור קבוע לגבות", serviceType: "מיקרובליידינג, הצללת פודרה ושיטה משולבת", description: "איפור קבוע לגבות בהתאמה אישית למבנה הפנים, לגבה הטבעית ולסוג העור.", path: "/brows" })} /><JsonLd data={faqSchema(BROWS_FAQ)} /><BrowsPage /></>;
}
