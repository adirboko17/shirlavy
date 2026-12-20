import type { Metadata } from "next";
import "./home.css";
import { HomePage } from "@/components/home";
import { SITE_URL } from "@/lib/data";
import { breadcrumbSchema, pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";
import { getInstagramWallData } from "@/lib/instagram";

export const metadata: Metadata = pageMetadata({
  path: "/",
  title: "איפור קבוע לגבות בבאר שבע | שיר לביא אסתטיקה מתקדמת",
  description: "איפור קבוע לגבות, הסרת איפור קבוע בלייזר ואקדמיה מקצועית בבאר שבע. מיקרובליידינג, הצללת פודרה ושיטה משולבת בהתאמה אישית.",
  image: `${SITE_URL}/slots/home-hero-main.webp`,
});

export default async function Page() {
  const instagram = await getInstagramWallData();
  return <><JsonLd data={breadcrumbSchema([["ראשי", "/"]])} /><HomePage instagram={instagram} /></>;
}
