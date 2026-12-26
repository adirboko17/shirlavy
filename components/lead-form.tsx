"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { waLink } from "@/lib/data";
import { pushEvent } from "@/lib/analytics";
import { LEAD_SERVICES } from "@/lib/service-pages";

// CRM-ready: set NEXT_PUBLIC_LEAD_ENDPOINT to the CRM intake URL to also POST
// leads server-side. Until then the form works through WhatsApp only.
const LEAD_ENDPOINT = process.env.NEXT_PUBLIC_LEAD_ENDPOINT ?? "https://crm.shirlavy.co.il/api/leads";
const ATTR_COOKIE = "sl_attr";
const ATTR_MAX_AGE = 90 * 24 * 60 * 60;

type Attribution = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  gclid?: string;
  fbclid?: string;
  ttclid?: string;
  landing_path?: string;
  referrer?: string;
};

function captureAttribution(): Attribution {
  try {
    const existing = document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${ATTR_COOKIE}=`))
      ?.slice(ATTR_COOKIE.length + 1);
    if (existing) return JSON.parse(decodeURIComponent(existing)) as Attribution;
    const params = new URLSearchParams(window.location.search);
    const attr: Attribution = { landing_path: window.location.pathname };
    for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid", "ttclid"] as const) {
      const value = params.get(key);
      if (value) attr[key] = value.slice(0, 200);
    }
    if (document.referrer) attr.referrer = document.referrer.slice(0, 200);
    document.cookie = `${ATTR_COOKIE}=${encodeURIComponent(JSON.stringify(attr))}; path=/; max-age=${ATTR_MAX_AGE}; SameSite=Lax`;
    return attr;
  } catch {
    return {};
  }
}

export function LeadForm({ defaultService, heading = "השאירי פרטים, ונחזור אלייך.", intro = "מלאי שם וטלפון, ונכין עבורך הודעת וואטסאפ לשיר. בלי התחייבות." }: {
  defaultService: string;
  heading?: string;
  intro?: string;
}) {
  const [form, setForm] = useState({ name: "", phone: "", service: defaultService, message: "", consent: false });
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);
  const statusRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    captureAttribution();
  }, []);

  useEffect(() => {
    if (sent) statusRef.current?.focus();
  }, [sent]);

  const errs = {
    name: form.name.trim().length < 2 ? "נא למלא שם מלא" : "",
    phone: !/^0\d{8,9}$/.test(form.phone.replace(/[\s-]/g, "")) ? "נא למלא מספר טלפון תקין" : "",
    consent: !form.consent ? "נדרש אישור ליצירת קשר כדי להמשיך" : "",
  };

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid = (Object.keys(errs) as (keyof typeof errs)[]).find((key) => errs[key]);
    if (invalid) {
      setTried(true);
      const field = event.currentTarget.elements.namedItem(invalid) as HTMLElement | null;
      field?.focus();
      return;
    }
    const attribution = captureAttribution();
    const eventId = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `lead-${Date.now()}`;
    // Measurement carries no name/phone/message text — attribution only.
    pushEvent("lead_submit", {
      event_id: eventId,
      service: form.service,
      page_path: window.location.pathname,
      ...attribution,
    });
    if (LEAD_ENDPOINT) {
      try {
        void fetch(LEAD_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          keepalive: true,
          body: JSON.stringify({
            name: form.name.trim(),
            phone: form.phone.replace(/[\s-]/g, ""),
            service: form.service,
            message: form.message.trim(),
            consent_contact: true,
            consent_text_version: "v2-2026-12-26",
            event_id: eventId,
            page_path: window.location.pathname,
            attribution,
          }),
        }).catch(() => undefined);
      } catch {
        // WhatsApp flow continues regardless of CRM availability.
      }
    }
    const waText = [
      `היי שיר, שמי ${form.name.trim()}.`,
      `אשמח לפרטים ובדיקת התאמה: ${form.service}.`,
      `טלפון: ${form.phone.trim()}`,
      form.message.trim(),
    ].filter(Boolean).join("\n");
    setSent(true);
    window.open(waLink(waText), "_blank", "noopener,noreferrer");
  }

  return (
    <section className="service-lead" id="lead-form" aria-labelledby="lead-form-title">
      <div className="treatment-container service-lead__grid">
        <div className="service-lead__intro">
          <span className="treatment-label">בדיקת התאמה</span>
          <h2 id="lead-form-title">{heading}</h2>
          <p>{intro}</p>
          <p className="service-lead__note">מעדיפה לדבר עכשיו? <a href={waLink(`היי שיר, אשמח לפרטים ובדיקת התאמה: ${form.service}.`)} target="_blank" rel="noopener noreferrer">כתבי לשיר בוואטסאפ</a></p>
        </div>
        {sent ? (
          <div className="service-lead__done" role="status">
            <span className="service-lead__mark" aria-hidden="true">✓</span>
            <h3 ref={statusRef} tabIndex={-1}>ההודעה מוכנה, {form.name.trim().split(" ")[0]}.</h3>
            <p>פתחנו עבורך את וואטסאפ עם הפרטים. בדקי את ההודעה ושלחי — ושיר תחזור אלייך אישית.</p>
            <button type="button" className="service-lead__edit" onClick={() => setSent(false)}>עריכת הפרטים</button>
          </div>
        ) : (
          <form className="service-lead__form" noValidate onSubmit={handleSubmit}>
            <label className="service-lead__field">
              <span>שם מלא</span>
              <input name="name" type="text" required autoComplete="name" value={form.name} onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))} aria-invalid={tried && !!errs.name} aria-describedby={tried && errs.name ? "lead-name-error" : undefined} />
              {tried && errs.name ? <span className="service-lead__error" id="lead-name-error">{errs.name}</span> : null}
            </label>
            <label className="service-lead__field">
              <span>טלפון</span>
              <input name="phone" type="tel" required autoComplete="tel" dir="ltr" value={form.phone} onChange={(e) => setForm((s) => ({ ...s, phone: e.target.value }))} aria-invalid={tried && !!errs.phone} aria-describedby={tried && errs.phone ? "lead-phone-error" : undefined} />
              {tried && errs.phone ? <span className="service-lead__error" id="lead-phone-error">{errs.phone}</span> : null}
            </label>
            <label className="service-lead__field">
              <span>במה את מתעניינת?</span>
              <select name="service" value={form.service} onChange={(e) => setForm((s) => ({ ...s, service: e.target.value }))}>
                {LEAD_SERVICES.map((service) => <option key={service} value={service}>{service}</option>)}
              </select>
            </label>
            <label className="service-lead__field">
              <span>הודעה (לא חובה)</span>
              <textarea name="message" rows={3} value={form.message} onChange={(e) => setForm((s) => ({ ...s, message: e.target.value }))} placeholder="מוזמנת לכתוב לי כאן…" />
            </label>
            <label className="service-lead__consent">
              <input name="consent" type="checkbox" checked={form.consent} onChange={(e) => setForm((s) => ({ ...s, consent: e.target.checked }))} aria-invalid={tried && !!errs.consent} aria-describedby={tried && errs.consent ? "lead-consent-error" : undefined} />
              <span>אני מאשרת ששיר לביא תיצור איתי קשר בוואטסאפ או בטלפון בנוגע לפנייה זו. <Link href="/policies/privacy">מדיניות הפרטיות</Link></span>
            </label>
            {tried && errs.consent ? <span className="service-lead__error" id="lead-consent-error">{errs.consent}</span> : null}
            <button type="submit" className="treatment-cta service-lead__submit">שליחה בוואטסאפ<span aria-hidden="true">←</span></button>
            <p className="service-lead__fineprint">השליחה מתבצעת בוואטסאפ, לאחר שתאשרי את ההודעה. הפרטים משמשים ליצירת קשר בנוגע לפנייה זו בלבד.</p>
            <p className="service-lead__fineprint">הפרטים שתמסרי (שם וטלפון) נאספים על ידי שיר לביא, אסתטיקה מתקדמת, באר שבע (בעלת השליטה במאגר), וישמשו ליצירת קשר ולקביעת ייעוץ בלבד. אין חובה חוקית למסור אותם; בלי טלפון לא נוכל לחזור אלייך. הפרטים לא יועברו לצדדים שלישיים אלא לספקי המערכות שמפעילים עבורנו את האתר והלקוחות, לצורך זה בלבד. עומדות לך זכות עיון במידע וזכות לבקש את תיקונו; לפנייה: office@shirlavy.co.il, ‎+972 50-244-4994. הסכמה נפרדת למסרים שיווקיים תתבקש בנפרד ואינה תנאי לקבלת השירות.</p>
          </form>
        )}
      </div>
    </section>
  );
}
