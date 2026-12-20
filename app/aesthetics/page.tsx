import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { AestheticsPage } from "@/components/treatments";
import "../treatments.css";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbSchema, pageMetadata } from "@/lib/seo";
import "./coming-soon.css";

// Switch to false at launch. The original page and its content remain intact.
const AESTHETICS_COMING_SOON = true;

export const metadata: Metadata = pageMetadata({ path: "/aesthetics", title: "טיפולי אסתטיקה בבאר שבע | שיר לביא", description: "טיפולי אסתטיקה מתקדמת של שיר לביא בבאר שבע — העמוד בבנייה וכל הפרטים יעלו כאן בקרוב." });

export default function Page() {
  if (AESTHETICS_COMING_SOON) {
    return <><JsonLd data={breadcrumbSchema([["ראשי", "/"], ["טיפולי אסתטיקה", "/aesthetics"]])} /><section className="aesthetics-coming-soon" aria-labelledby="aesthetics-coming-soon-title">
      <div className="aesthetics-coming-soon__content">
        <div className="aesthetics-coming-soon__brand">
          <Image src="/assets/logo-gold.png" alt="שיר לביא אסתטיקה מתקדמת" width={440} height={347} sizes="220px" priority />
        </div>
        <span className="aesthetics-coming-soon__label">טיפולי אסתטיקה</span>
        <h1 id="aesthetics-coming-soon-title">טיפולי אסתטיקה בבאר שבע — בקרוב.</h1>
        <p>משהו יפה בדרך.<br />כל הפרטים על טיפולי האסתטיקה יעלו כאן בקרוב.</p>
        <Link className="aesthetics-coming-soon__back" href="/">בחזרה לעמוד הבית <span aria-hidden="true">←</span></Link>
      </div>
    </section></>;
  }
  return <AestheticsPage />;
}
