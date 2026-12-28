import type { Metadata } from "next";
import { RemovalPage } from "@/components/treatments";
import "../treatments.css";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbSchema, pageMetadata, serviceSchema } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  path: "/removal",
  title: "הסרת איפור קבוע בלייזר באר שבע | תיקון איפור קבוע כושל | שיר לביא",
  description: "הסרת איפור קבוע בלייזר בבאר שבע: הבהרה או הסרה של איפור קבוע כושל, ישן או כהה מדי בגבות, בלייזר או ברמובר לפי ההתאמה. לפני הטיפול נבדקים העור ועומק הפיגמנט, ומספר הטיפולים נקבע לפיהם. ייעוץ ובדיקת התאמה ללא עלות.",
});

export default function Page() {
  return <><JsonLd data={breadcrumbSchema([["ראשי", "/"], ["הסרת איפור קבוע", "/removal"]])} /><JsonLd data={serviceSchema({ name: "הסרת איפור קבוע בלייזר", serviceType: "הסרת איפור קבוע בלייזר", description: "הבהרה או הסרה של איפור קבוע ישן, כושל או לא רצוי באמצעות לייזר, לאחר בדיקת התאמה אישית.", path: "/removal" })} /><RemovalPage /></>;
}
