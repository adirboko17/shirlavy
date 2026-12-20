import type { Metadata } from "next";
import Link from "next/link";
import { waLink } from "@/lib/data";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbSchema, pageMetadata } from "@/lib/seo";
import { TreatmentHero, TreatmentLabel, TreatmentCta } from "@/components/treatment-ui";
import { LeadForm } from "@/components/lead-form";
import "../treatments.css";
import "../service-pages.css";

export const metadata: Metadata = pageMetadata({
  path: "/aesthetics",
  title: "טיפולי אסתטיקה בבאר שבע | שיר לביא",
  description: "טיפולי אסתטיקה מתקדמת בבאר שבע: הסרת שיער בלייזר LUMÉRA, טיפולי RF ומיקרונידלינג REVÉRA לפנים ולגוף, בהתאמה אישית ובדיקת התאמה לפני כל טיפול.",
  image: "/assets/devices/devices-duo.webp",
});

const SERVICES = [
  {
    href: "/laser-hair-removal",
    label: "LUMÉRA",
    title: "הסרת שיער בלייזר",
    text: "טיפול בודד, בלי התחייבות לסדרה. אזור אחד, שלושה אזורים או גוף מלא — בהתאמה לגוון העור ולסוג השיער.",
  },
  {
    href: "/rf-face",
    label: "REVÉRA · פנים",
    title: "טיפולי RF לפנים",
    text: "מיצוק והידוק עור, שיפור מרקם, קמטוטים וצלקות אקנה, בתוכנית אישית לאחר בדיקת התאמה.",
  },
  {
    href: "/rf-body",
    label: "REVÉRA · גוף",
    title: "טיפולי RF לגוף",
    text: "מיצוק, שיפור מראה צלוליט וסימני מתיחה בבטן, בירכיים, בישבן ובזרועות.",
  },
  {
    href: "/medical-aesthetics",
    label: "בידי רופא מוסמך",
    title: "אסתטיקה רפואית",
    text: "טיפולי אסתטיקה רפואית בקליניקה, לאחר ייעוץ והתאמה אישית.",
  },
] as const;

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([["ראשי", "/"], ["טיפולי אסתטיקה", "/aesthetics"]])} />
      <div className="treatment-page treatment-aesthetics">
        <TreatmentHero
          label="טיפולי אסתטיקה"
          title={<>טיפולי אסתטיקה בבאר שבע<em>להרגיש טוב. להישאר את.</em></>}
          text="טיפולים לעור ולגוף במכשור המתקדם של הקליניקה — LUMÉRA להסרת שיער ו־REVÉRA לטיפולי RF ומיקרונידלינג. כל טיפול מתחיל בבדיקת התאמה אישית."
          image="devices-duo"
          fullBleed
          caption="LUMÉRA ו־REVÉRA · מכשור הקליניקה"
        >
          <TreatmentCta href={waLink("היי שיר, אשמח לייעוץ לגבי טיפולי אסתטיקה.")}>לשיחת ייעוץ</TreatmentCta>
          <a className="treatment-link" href="#aesthetic-services">להכיר את הטיפולים <span aria-hidden="true">↓</span></a>
        </TreatmentHero>

        <section className="treatment-section" id="aesthetic-services" aria-labelledby="aesthetic-services-title">
          <div className="treatment-container">
            <div className="treatment-heading">
              <div><TreatmentLabel>הטיפולים בקליניקה</TreatmentLabel><h2 id="aesthetic-services-title">בחרי את הטיפול שלך</h2></div>
              <p>כל טיפול בעמוד משלו — עם הסבר מלא, שאלות נפוצות ובדיקת התאמה.</p>
            </div>
            <nav className="service-related__grid service-hub__grid" aria-label="טיפולי אסתטיקה">
              {SERVICES.map((service) => (
                <Link key={service.href} href={service.href}>
                  <span className="service-hub__label">{service.label}</span>
                  <h3>{service.title}</h3>
                  <p>{service.text}</p>
                  <span>לפרטים <span aria-hidden="true">←</span></span>
                </Link>
              ))}
            </nav>
            <p className="service-disclaimer">כל טיפול מותנה בתשאול בריאותי ובדיקת התאמה לטיפול. התוצאות משתנות מאישה לאישה.</p>
          </div>
        </section>

        <section className="treatment-section" id="aesthetic-devices" aria-labelledby="aesthetic-devices-title">
          <div className="treatment-container">
            <div className="treatment-heading">
              <div><TreatmentLabel>המכשירים של הקליניקה</TreatmentLabel><h2 id="aesthetic-devices-title">הכירו את המכשירים</h2></div>
              <p>הטכנולוגיה שמאחורי הטיפולים — מה היא עושה, איך היא עובדת ולמי היא מתאימה.</p>
            </div>
            <nav className="service-related__grid service-hub__grid" aria-label="מכשירי הקליניקה">
              <Link href="/lumera">
                <span className="service-hub__label">LUMÉRA</span>
                <h3>הסרת שיער בלייזר LUMÉRA</h3>
                <p>לייזר דיודה עם קירור ספיר, במודל טיפול בודד בלי התחייבות לסדרה.</p>
                <span>לפרטים <span aria-hidden="true">←</span></span>
              </Link>
              <Link href="/revera">
                <span className="service-hub__label">REVÉRA</span>
                <h3>טיפולי RF ומיקרונידלינג REVÉRA</h3>
                <p>מיצוק, מרקם, צלקות אקנה, צלוליט וסימני מתיחה — לפנים ולגוף.</p>
                <span>לפרטים <span aria-hidden="true">←</span></span>
              </Link>
            </nav>
          </div>
        </section>

        <LeadForm defaultService="הסרת שיער בלייזר LUMÉRA" heading="לא בטוחה איזה טיפול מתאים לך?" intro="השאירי פרטים, ושיר תחזור אלייך לשיחה אישית ולבדיקת התאמה." />

                <section className="treatment-section service-articles" aria-labelledby="aesthetic-articles-title">
          <div className="treatment-container">
            <div className="treatment-heading"><div><TreatmentLabel>קריאה נוספת</TreatmentLabel><h2 id="aesthetic-articles-title">לקרוא לפני שמחליטים</h2></div></div>
            <nav className="service-related__grid" aria-label="מאמרים קשורים">
              <Link href="/articles/rf-skin-tightening-beersheba"><h3>מיצוק עור ב־RF — המדריך המלא</h3><p>איך RF ומיקרונידלינג בונים קולגן, ולמי הטיפול מתאים.</p><span>לקריאה <span aria-hidden="true">←</span></span></Link>
              <Link href="/articles/laser-hair-removal-beersheba"><h3>הסרת שיער בלייזר — המדריך המלא</h3><p>איך לייזר דיודה מסיר שיער וכמה טיפולים צריך.</p><span>לקריאה <span aria-hidden="true">←</span></span></Link>
            </nav>
          </div>
        </section>

<section className="treatment-closing">
          <div className="treatment-container">
            <div><TreatmentLabel>שיר לביא · הקליניקה בבאר שבע</TreatmentLabel><h2>נתחיל בשיחה אישית.</h2></div>
            <TreatmentCta href={waLink("היי שיר, אשמח לייעוץ ללא עלות לגבי טיפולי אסתטיקה.")}>בואי נדבר על הטיפול</TreatmentCta>
          </div>
        </section>
      </div>
    </>
  );
}
