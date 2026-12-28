import type { Metadata } from "next";
import "./home.css";
import { HomePage } from "@/components/home";
import { SITE_URL } from "@/lib/data";
import { breadcrumbSchema, faqSchema, pageMetadata } from "@/lib/seo";
import { HOME_FAQ } from "@/lib/faq";
import { JsonLd } from "@/components/json-ld";
import { getInstagramWallData } from "@/lib/instagram";

export const metadata: Metadata = pageMetadata({
  path: "/",
  title: "שיר לביא | איפור קבוע, הסרת שיער בלייזר, מיצוק העור ואקדמיה בבאר שבע",
  description: "איפור קבוע לגבות, הסרת איפור קבוע בלייזר ואקדמיה מקצועית בבאר שבע. מיקרובליידינג, הצללת פודרה ושיטה משולבת בהתאמה אישית.",
  image: `${SITE_URL}/slots/home-hero-main.webp`,
});

export default async function Page() {
  const instagram = await getInstagramWallData();
  return <><JsonLd data={breadcrumbSchema([["ראשי", "/"]])} /><JsonLd data={faqSchema(HOME_FAQ)} /><HomePage instagram={instagram} /></>;
}
