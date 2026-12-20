import type { Metadata } from "next";
import { AboutPage } from "@/components/about";
import "../about.css";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbSchema, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ path: "/about", title: "שיר לביא | איפור קבוע לגבות בבאר שבע", description: "הכירי את שיר לביא, מומחית לאיפור קבוע לגבות בבאר שבע, והדרך מהקליניקה לאקדמיה להכשרת נשות מקצוע." });

export default function Page() {
  return <><JsonLd data={breadcrumbSchema([["ראשי", "/"], ["נעים להכיר", "/about"]])} /><AboutPage /></>;
}
