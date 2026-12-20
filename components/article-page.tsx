import Link from "next/link";
import type { ReactNode } from "react";
import { waLink } from "@/lib/data";
import { TREATMENT_DISCLAIMER } from "@/lib/content";
import { ARTICLES, type Article } from "@/lib/articles";
import { TreatmentHero, TreatmentLabel, TreatmentCta } from "./treatment-ui";
import { LeadForm } from "./lead-form";

// Minimal inline renderer for article copy: [text](/path) links and **bold**.
function renderInline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\((\/[^)]+)\)|\*\*([^*]+)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    if (match[1] !== undefined) {
      parts.push(
        <Link key={key++} href={match[2]} className="article-inline-link">
          {match[1]}
        </Link>,
      );
    } else {
      parts.push(<strong key={key++}>{match[3]}</strong>);
    }
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts;
}

export function ArticlePage({ article }: { article: Article }) {
  const wa = waLink(article.waMessage);
  const related = article.relatedArticles
    .map((slug) => ARTICLES.find((item) => item.slug === slug))
    .filter((item): item is Article => Boolean(item));

  return (
    <div className="treatment-page article-page">
      <TreatmentHero
        label={`מאמרים · ${article.axis}`}
        title={
          <>
            {article.h1} <em>{article.h1Accent}</em>
          </>
        }
        text={article.excerpt}
        image={article.heroImage}
        fullBleed
        caption={article.heroCaption}
      >
        <TreatmentCta href={wa}>לבדיקת התאמה בוואטסאפ</TreatmentCta>
        <Link className="treatment-link" href="/articles">
          לכל המאמרים <span aria-hidden="true">←</span>
        </Link>
      </TreatmentHero>

      <section className="treatment-section article-body-section">
        <div className="treatment-container article-body">
          <p className="article-byline">
            מאת שיר לביא · שיר לביא אסתטיקה מתקדמת, באר שבע · עודכן{" "}
            {new Date(article.dateModified).toLocaleDateString("he-IL")}
          </p>
          {article.intro.map((paragraph) => (
            <p key={paragraph.slice(0, 32)} className="article-lead">
              {renderInline(paragraph)}
            </p>
          ))}

          {article.sections.map((section) => (
            <div key={section.heading} className="article-section">
              <h2>{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 32)}>{renderInline(paragraph)}</p>
              ))}
              {section.list ? (
                <ul className="article-list">
                  {section.list.map((item) => (
                    <li key={item.slice(0, 32)}>{renderInline(item)}</li>
                  ))}
                </ul>
              ) : null}
              {section.table ? (
                <div className="article-table-wrap">
                  <table className="article-table">
                    <thead>
                      <tr>
                        {section.table.head.map((cell) => (
                          <th key={cell}>{cell}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {section.table.rows.map((row) => (
                        <tr key={row.join("|")}>
                          {row.map((cell) => (
                            <td key={cell}>{renderInline(cell)}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </div>
          ))}

          <div className="article-section article-faq">
            <h2>שאלות נפוצות</h2>
            {article.faq.map((item) => (
              <div key={item.q} className="article-faq__item">
                <h3>{item.q}</h3>
                <p>{renderInline(item.a)}</p>
              </div>
            ))}
          </div>

          <p className="service-disclaimer">{TREATMENT_DISCLAIMER} התוצאות משתנות מאישה לאישה.</p>

          <div className="article-cta">
            <div>
              <TreatmentLabel>שיר לביא · הקליניקה בבאר שבע</TreatmentLabel>
              <h2>רוצה לדעת אם זה מתאים לך?</h2>
              <p>שלחי הודעה בוואטסאפ לבדיקת התאמה אישית — בלי התחייבות ובלי לחץ.</p>
            </div>
            <TreatmentCta href={wa}>לבדיקת התאמה בוואטסאפ</TreatmentCta>
          </div>
        </div>
      </section>

      <LeadForm defaultService={article.serviceName} />

      <section className="treatment-section service-related" aria-labelledby="article-related-services">
        <div className="treatment-container">
          <div className="treatment-heading">
            <div>
              <TreatmentLabel>המשך טבעי</TreatmentLabel>
              <h2 id="article-related-services">הטיפולים הקשורים למאמר</h2>
            </div>
          </div>
          <nav className="service-related__grid" aria-label="שירותים קשורים">
            {article.relatedServices.map((item) => (
              <Link key={item.href} href={item.href}>
                <h3>{item.label}</h3>
                <p>{item.text}</p>
                <span>
                  לפרטים <span aria-hidden="true">←</span>
                </span>
              </Link>
            ))}
          </nav>
        </div>
      </section>

      {related.length > 0 ? (
        <section className="treatment-section article-more" aria-labelledby="article-more-title">
          <div className="treatment-container">
            <div className="treatment-heading">
              <div>
                <TreatmentLabel>עוד לקרוא</TreatmentLabel>
                <h2 id="article-more-title">מאמרים נוספים שיעניינו אותך</h2>
              </div>
            </div>
            <div className="articles-grid">
              {related.map((item) => (
                <Link key={item.slug} href={`/articles/${item.slug}`} className="article-card">
                  <span className="article-card__axis">{item.axis}</span>
                  <h3>
                    {item.h1} {item.h1Accent}
                  </h3>
                  <p>{item.excerpt}</p>
                  <span className="article-card__more">
                    לקריאה <span aria-hidden="true">←</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
