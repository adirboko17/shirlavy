import Link from "next/link";
import Image from "next/image";
import { waLink } from "@/lib/data";
import { TREATMENT_DISCLAIMER } from "@/lib/content";
import type { ServicePageData } from "@/lib/service-pages";
import { TreatmentHero, TreatmentLabel, TreatmentCta, TreatmentProcess, TreatmentFaq } from "./treatment-ui";
import { ResultPhotoCard } from "./ui";
import { LeadForm } from "./lead-form";
import slotMap from "@/lib/slot-map.json";

export function ServicePage({ page }: { page: ServicePageData }) {
  const wa = waLink(page.waMessage);
  const prefix = page.slug;
  return (
    <div className={`treatment-page treatment-service treatment-${page.slug}`}>
      <TreatmentHero
        label={page.label}
        title={<>{page.title}<em>{page.titleAccent}</em></>}
        text={page.heroText}
        image={page.heroImage}
        fullBleed
        caption={page.heroCaption}
      >
        <TreatmentCta href={wa}>לבדיקת התאמה בוואטסאפ</TreatmentCta>
        <a className="treatment-link" href="#lead-form">השארת פרטים <span aria-hidden="true">↓</span></a>
      </TreatmentHero>

      <nav className="treatment-page-nav" aria-label={`בעמוד ${page.breadcrumbLabel}`}>
        {page.nav.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
      </nav>

      <section className="treatment-section" id={`${prefix}-intro`}>
        <div className="treatment-container treatment-split">
          <div className="treatment-section-intro">
            <TreatmentLabel>{page.intro.label}</TreatmentLabel>
            <h2>{page.intro.heading.split("\n").map((line, i, arr) => <span key={line}>{line}{i < arr.length - 1 ? <br /> : null}</span>)}</h2>
          </div>
          <div className="treatment-detail-blocks">
            {page.intro.paragraphs.map((paragraph) => <p key={paragraph.slice(0, 24)}>{paragraph}</p>)}
            <p className="service-disclaimer">{TREATMENT_DISCLAIMER}</p>
          </div>
        </div>
      </section>

      <section className="treatment-section service-benefits" id={`${prefix}-benefits`}>
        <div className="treatment-container">
          <div className="treatment-heading"><div><TreatmentLabel>היתרונות</TreatmentLabel><h2>{page.benefits.heading}</h2></div></div>
          <div className="treatment-reasons service-benefits__grid">
            {page.benefits.items.map(([title, text], index) => (
              <div key={title}><span className="treatment-reason-number" aria-hidden="true">0{index + 1}</span><h3>{title}</h3><p>{text}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="treatment-section" id={`${prefix}-how`}>
        <div className="treatment-container treatment-split">
          <div className="treatment-section-intro">
            <TreatmentLabel>איך זה עובד</TreatmentLabel><h2>{page.how.heading}</h2>
            {page.deviceImage ? (
              <figure className="service-device">
                <div className="service-device__photo"><Image src={slotMap[page.deviceImage]} alt={page.deviceCaption ?? page.serviceName} fill sizes="(max-width: 760px) 100vw, 40vw" /></div>
                {page.deviceCaption ? <figcaption>{page.deviceCaption}</figcaption> : null}
              </figure>
            ) : null}
          </div>
          <div className="treatment-detail-blocks">
            {page.how.blocks.map(([title, text]) => <article key={title}><h3>{title}</h3><p>{text}</p></article>)}
          </div>
        </div>
      </section>

      {page.gallery ? (
        <section className="treatment-section treatment-gallery" id={`${prefix}-gallery`}>
          <div className="treatment-container">
            <div className="treatment-heading"><div><TreatmentLabel>מהקליניקה</TreatmentLabel><h2>{page.gallery.heading}</h2></div><p>{page.gallery.note}</p></div>
            <div className="service-gallery">
              {page.gallery.slots.map((slot) => <ResultPhotoCard key={slot} slotId={slot} />)}
            </div>
          </div>
        </section>
      ) : null}

      <div id={`${prefix}-process`} className="treatment-anchor">
        <TreatmentProcess title={page.process.title} intro={page.process.intro} items={page.process.items} />
      </div>

      {page.pricing ? (
        <section className="treatment-section service-pricing" id={`${prefix}-pricing`}>
          <div className="treatment-container">
            <div className="treatment-heading"><div><TreatmentLabel>מודל ומחיר</TreatmentLabel><h2>{page.pricing.heading}</h2></div></div>
            <div className="service-pricing__options">
              {page.pricing.options.map(([title, text]) => (
                <article key={title}><h3>{title}</h3><p>{text}</p></article>
              ))}
            </div>
            {page.pricing.paragraphs.map((paragraph) => <p key={paragraph.slice(0, 24)} className="service-pricing__note">{paragraph}</p>)}
            <div className="treatment-actions"><TreatmentCta href={wa}>למחיר מדויק ובדיקת התאמה</TreatmentCta>{page.pricing.link ? <Link className="treatment-cta" href={page.pricing.link.href}>{page.pricing.link.text}<span aria-hidden="true">←</span></Link> : null}</div>
          </div>
        </section>
      ) : null}

      {page.extra ? (
        <section className="treatment-section service-extra" id={page.extra.id}>
          <div className="treatment-container">
            <div className="treatment-heading"><div><TreatmentLabel>{page.extra.label}</TreatmentLabel><h2>{page.extra.heading}</h2></div></div>
            <div className="service-extra__grid">
              <div>
                {page.extra.paragraphs.map((paragraph) => <p key={paragraph.slice(0, 24)}>{paragraph}</p>)}
                <div className="treatment-actions"><Link className="treatment-cta" href={page.extra.linkHref}>{page.extra.linkText}<span aria-hidden="true">←</span></Link></div>
              </div>
              {page.extra.slots ? (
                <div className="service-gallery service-gallery--pair">
                  {page.extra.slots.map((slot) => <ResultPhotoCard key={slot} slotId={slot} />)}
                </div>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      <div id={`${prefix}-faq`} className="treatment-anchor">
        <TreatmentFaq items={page.faq} />
      </div>

      {page.articles ? (
        <section className="treatment-section service-articles" aria-labelledby={`${prefix}-articles-title`}>
          <div className="treatment-container">
            <div className="treatment-heading"><div><TreatmentLabel>קריאה נוספת</TreatmentLabel><h2 id={`${prefix}-articles-title`}>לקרוא לפני שמחליטים</h2></div></div>
            <nav className="service-related__grid" aria-label="מאמרים קשורים">
              {page.articles.map((item) => (
                <Link key={item.href} href={item.href}><h3>{item.label}</h3><p>{item.text}</p><span>לקריאה <span aria-hidden="true">←</span></span></Link>
              ))}
            </nav>
          </div>
        </section>
      ) : null}

      <LeadForm defaultService={page.serviceName} />

      <section className="treatment-section service-related" aria-labelledby={`${prefix}-related-title`}>
        <div className="treatment-container">
          <div className="treatment-heading"><div><TreatmentLabel>עוד בקליניקה</TreatmentLabel><h2 id={`${prefix}-related-title`}>אולי יעניין אותך גם</h2></div></div>
          <nav className="service-related__grid" aria-label="שירותים נוספים">
            {page.related.map((item) => (
              <Link key={item.href} href={item.href}><h3>{item.label}</h3><p>{item.text}</p><span>לפרטים <span aria-hidden="true">←</span></span></Link>
            ))}
          </nav>
        </div>
      </section>

      <section className="treatment-closing">
        <div className="treatment-container">
          <div><TreatmentLabel>שיר לביא · הקליניקה בבאר שבע</TreatmentLabel><h2>{page.closingTitle}</h2></div>
          <TreatmentCta href={wa}>בואי נדבר על הטיפול</TreatmentCta>
        </div>
      </section>

      <a className="service-wa-fab" href={wa} target="_blank" rel="noopener noreferrer" aria-label={`וואטסאפ — ${page.serviceName}`}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3.5a8.5 8.5 0 0 0-7.3 12.8L3.5 20.5l4.3-1.1A8.5 8.5 0 1 0 12 3.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><path d="M9 8.8c.2 2.3 2 4.3 4.3 4.9l1.2-1.4 2 .9c-.3 1.3-1.2 2-2.5 1.9-3.4-.2-6.4-3.2-6.6-6.6C7.3 7.2 8 6.3 9.3 6l.9 2L9 8.8Z" fill="currentColor" /></svg>
        <span>וואטסאפ</span>
      </a>
    </div>
  );
}
