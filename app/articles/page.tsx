import type { Metadata } from "next";
import Link from "next/link";
import { ARTICLES } from "@/lib/articles";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbSchema, pageMetadata } from "@/lib/seo";
import { TreatmentHero, TreatmentLabel } from "@/components/treatment-ui";
import "../treatments.css";
import "../service-pages.css";
import "./articles.css";

export const metadata: Metadata = pageMetadata({
  path: "/articles",
  title: "מאמרים: איפור קבוע, הסרת שיער בלייזר, מיצוק וקורסים | שיר לביא",
  description:
    "מדריכים מקצועיים מהקליניקה והאקדמיה של שיר לביא בבאר שבע: מיצוק עור ב־RF, הסרת שיער בלייזר, הסרת איפור קבוע כושל, מיקרובליידינג וקורסי איפור קבוע.",
});

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([["ראשי", "/"], ["מאמרים", "/articles"]])} />
      <div className="treatment-page articles-index">
        <TreatmentHero
          label="מאמרים ומדריכים"
          title={
            <>
              מדריכי איפור קבוע, לייזר ומיצוק עור <em>ידע מקצועי, בלי בלופים</em>
            </>
          }
          text="מדריכים כנים מהקליניקה והאקדמיה בבאר שבע: איך טיפולים באמת עובדים, למי הם מתאימים, ומה חשוב לבדוק לפני שמחליטים. בלי הבטחות מוגזמות — עם מקצועיות ואמת."
          image="revera-hero"
          fullBleed
          caption="שיר לביא אסתטיקה מתקדמת · באר שבע"
        />
        <section className="treatment-section">
          <div className="treatment-container">
            <div className="treatment-heading">
              <div>
                <TreatmentLabel>כל המאמרים</TreatmentLabel>
                <h2>מה מעניין אותך היום?</h2>
              </div>
            </div>
            <div className="articles-grid">
              {ARTICLES.map((article) => (
                <Link key={article.slug} href={`/articles/${article.slug}`} className="article-card">
                  <span className="article-card__axis">{article.axis}</span>
                  <h3>
                    {article.h1} {article.h1Accent}
                  </h3>
                  <p>{article.excerpt}</p>
                  <span className="article-card__more">
                    לקריאה <span aria-hidden="true">←</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
