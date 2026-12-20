import type { Metadata } from "next";
import { AcademyPage } from "@/components/academy";
import "../academy.css";
import { JsonLd } from "@/components/json-ld";
import { BUSINESS_ID, breadcrumbSchema, pageMetadata } from "@/lib/seo";
import { SITE_URL } from "@/lib/data";

export const metadata: Metadata = pageMetadata({
  path: "/academy",
  title: "קורס מיקרובליידינג ואיפור קבוע בבאר שבע | שיר לביא",
  description: "קורס מיקרובליידינג ואיפור קבוע לגבות בבאר שבע: לימוד מעשי, קבוצות קטנות וליווי מקצועי גם אחרי סיום ההכשרה.",
});

const courseSchema = {
  "@context": "https://schema.org",
  "@type": "Course",
  name: "קורס מיקרובליידינג ואיפור קבוע לגבות",
  description: "הכשרה מעשית במיקרובליידינג, הצללת פודרה ושיטה משולבת לאיפור קבוע לגבות, בקבוצות קטנות או באופן פרטני, עם ליווי מקצועי גם לאחר סיום הקורס.",
  url: `${SITE_URL}/academy`,
  inLanguage: "he",
  provider: { "@id": BUSINESS_ID },
  hasCourseInstance: {
    "@type": "CourseInstance",
    courseMode: "onsite",
    location: {
      "@type": "Place",
      name: "שיר לביא אסתטיקה מתקדמת, באר שבע",
      address: { "@type": "PostalAddress", addressLocality: "באר שבע", addressCountry: "IL" },
    },
  },
};

export default function Page() {
  return <><JsonLd data={breadcrumbSchema([["ראשי", "/"], ["האקדמיה", "/academy"]])} /><JsonLd data={courseSchema} /><AcademyPage /></>;
}
