"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { waLink } from "@/lib/data";
import { GRADUATE_TESTIMONIALS } from "@/lib/content";
import { LeadForm } from "./lead-form";
import { TreatmentFaq } from "./treatment-ui";
import Link from "next/link";
import slotMap from "@/lib/slot-map.json";
import Image from "next/image";
import { ResponsiveCarousel } from "./ui";

const CONSULT = waLink("היי שיר, אשמח לשמוע על הלימודים באקדמיה ולבדוק איזה מסלול מתאים לי.");
const TRACKS = [
  {
    title: "מסלול אישי", label: "אחת על אחת",
    paragraphs: [
      "מסלול הכשרה פרטני ואקסקלוסיבי, אחת על אחת, המותאם באופן מלא לרמה, לקצב הלמידה ולצרכים האישיים שלך.",
      "כל שלב בתהליך נבנה במיוחד עבורך, עם דגש על דיוק מקצועי, תרגול מעשי, יחס אישי וליווי צמוד.",
      "בלי להתפשר על אף פרט, בלי לחץ לעמוד בקצב של אחרות – רק את, היכולות שלך והדרך שלך להפוך למקצועית ובטוחה בעצמך",
    ],
    message: "היי שיר, אשמח לשמוע פרטים על המסלול האישי באקדמיה.",
  },
  {
    title: "מסלול קבוצתי", label: "ללמוד יחד, בקבוצה קטנה",
    paragraphs: [
      "מסלול הכשרה בקבוצות קטנות ואינטימיות, המשלב למידה משותפת, יחס אישי ותשומת לב לכל תלמידה.",
      "הלימודים העיוניים מתקיימים בקבוצה, אך המבחן המעשי בסיום ההכשרה מתקיים באופן פרטני לחלוטין – אחת על אחת איתי, כדי להעניק לכל תלמידה את מלוא תשומת הלב, הדיוק והביטחון המקצועי.",
    ],
    message: "היי שיר, אשמח לשמוע פרטים על המסלול הקבוצתי באקדמיה.",
  },
];
const SUBJECTS = [
  ["מבנה הפנים ותכנון הגבה", "היכרות מעמיקה עם מבנה הפנים, הפרופורציות והסימטריה הטבעית. לימוד טכניקות מדידה, מיפוי ושרטוט סקיצה מדויקת, תוך התאמת מבנה הגבה לתווי הפנים הייחודיים של כל לקוחה, ליצירת תוצאה הרמונית ומחמיאה."],
  ["עור ופיגמנט", "הבנת סוגי העור, מאפייניהם והשפעתם על תהליך החדרת הפיגמנט וקליטתו. לימוד תורת הצבע, בחירת גוונים והתאמת הפיגמנט לגוון העור, לתת־הגוון ולמאפייני הלקוחה, תוך התייחסות לתהליך ההחלמה ולשינויי הגוון לאורך זמן."],
  ["מיקרובליידינג", "לימוד מעמיק של טכניקת המיקרובליידינג ליצירת הדמיית שערות עדינה וטבעית. שליטה בזוויות העבודה, בעומק ההחדרה, בלחץ היד ובכיווני צמיחת השיער, תוך הקפדה על דיוק, אחידות והתאמה אישית למבנה הגבה."],
  ["הצללת פודרה ושיטה משולבת", "היכרות עם טכניקות איפור קבוע באמצעות מכשור חשמלי, ליצירת הצללות רכות, מעברים מדורגים ומראה אחיד. לימוד השילוב בין הדמיית שערות להצללה, והתאמת הטכניקה למאפייני העור, למבנה הגבה ולתוצאה הרצויה."],
  ["היגיינה ובטיחות", "הקניית יסודות העבודה הבטוחה והמקצועית, לרבות חיטוי, מניעת זיהומים ושימוש נכון בציוד ובחומרים. זיהוי התוויות נגד, תשאול מקדים, שמירה על סביבת עבודה סטרילית ככל הנדרש והיכרות עם הנחיות הטיפול וההחלמה."],
  ["עבודה על מודליסטית", "יישום הידע התיאורטי והמעשי בטיפול אמיתי, משלב האבחון והייעוץ ועד לביצוע הטכניקה הנלמדת. התנסות מעשית בליווי ובהשגחה אישית, תוך חיזוק הביטחון, הדיוק, השליטה בטכניקה ויכולת ההתמודדות עם מצבים מקצועיים בזמן אמת."],
  ["ליווי לקוחה", "לימוד ניהול תהליך מקצועי מול הלקוחה, החל משיחת הייעוץ, תיאום הציפיות והאבחון ועד להנחיות שלאחר הטיפול. דגש על תקשורת נכונה, יצירת אמון, מתן מענה מקצועי וליווי הלקוחה לאורך תהליך ההחלמה"],
] as const;
const GALLERY = [
  { slot: "ac-gal-0", category: "class", caption: "לומדות את הטכניקה" },
  { slot: "ac-gal-1", category: "practice", caption: "הדגמה מקרוב" },
  { slot: "ac-gal-2", category: "class", caption: "מהתיאוריה לקליניקה" },
  { slot: "ac-gal-3", category: "class", caption: "שואלות, מתבוננות, לומדות" },
  { slot: "ac-gal-4", category: "practice", caption: "תכנון הגבה, שלב אחר שלב" },
  { slot: "ac-gal-5", category: "practice", caption: "תרגול בליווי אישי" },
];
const FILTERS = [["all", "כל הרגעים"], ["class", "בשיעור"], ["practice", "בתרגול"]] as const;

function AcademyLabel({ children }: { children: ReactNode }) {
  return <span className="academy-label">{children}</span>;
}

function AcademyPhoto({ slot, caption, className = "", priority = false }: { slot: keyof typeof slotMap; caption: string; className?: string; priority?: boolean }) {
  return <figure className={`academy-photo ${className}`}>
    <div><Image src={slotMap[slot]} alt={caption} fill sizes="(max-width: 760px) 72vw, 33vw" priority={priority} /></div>
    <figcaption>{caption}</figcaption>
  </figure>;
}

function AcademyLink({ href, children, light = false }: { href: string; children: ReactNode; light?: boolean }) {
  const external = href.startsWith("https://");
  return <a className={`academy-button${light ? " academy-button--light" : ""}`} href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>{children}<span aria-hidden="true">{external ? "←" : "↓"}</span></a>;
}

function AcademyHeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pauseForReducedMotion = () => {
      if (reducedMotion.matches) video.pause();
    };
    if (!reducedMotion.matches) void video.play().catch(() => setPlaying(false));
    reducedMotion.addEventListener("change", pauseForReducedMotion);
    return () => reducedMotion.removeEventListener("change", pauseForReducedMotion);
  }, []);

  return <div className="academy-hero__photo">
    {failed ? (
      <Image src={slotMap["ac-gal-0"]} alt="שיר מלמדת בשיעור באקדמיה לאיפור קבוע" fill sizes="(max-width: 760px) 100vw, 50vw" />
    ) : (
      <>
        <video
          ref={videoRef}
          src="/assets/academy-hero.mp4"
          poster={slotMap["ac-gal-0"]}
          muted
          loop
          playsInline
          preload="metadata"
          aria-label="סרטון מהאקדמיה של שיר לביא"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setFailed(true)}
        />
        <button
          type="button"
          className="academy-hero__video-toggle"
          aria-label={playing ? "עצירת הסרטון" : "הפעלת הסרטון"}
          onClick={() => {
            const video = videoRef.current;
            if (!video) return;
            if (video.paused) void video.play().catch(() => setPlaying(false));
            else video.pause();
          }}
        >
          <span aria-hidden="true">{playing ? "❚❚" : "▶"}</span>
        </button>
      </>
    )}
  </div>;
}

export function AcademyPage() {
  const [filter, setFilter] = useState("all");
  const [subject, setSubject] = useState<number | null>(0);
  const [quote, setQuote] = useState(0);
  const id = useId();
  const gallery = GALLERY.filter(item => filter === "all" || item.category === filter);
  const testimonial = GRADUATE_TESTIMONIALS[quote];

  return <div className="academy-page">
    <section className="academy-hero">
      <div className="academy-hero__layout">
        <div className="academy-hero__intro">
          <AcademyLabel>האקדמיה של שיר לביא · איפור קבוע</AcademyLabel>
          <h1>קורס מיקרובליידינג ואיפור קבוע בבאר שבע<br /><span>המקצוע שלך. העתיד שלך.</span></h1>
          <p className="academy-hero__description">גם אם את מתחילה מאפס, כאן מתחילה הדרך שלך לעולם האיפור הקבוע. ללמוד מקרוב עם שיר, בקצב שלך — מהבסיס ועד לביטחון בידיים.</p>
          <div className="academy-hero__actions"><AcademyLink href="#tracks">בואי להכיר את המסלולים</AcademyLink><a className="academy-text-link" href={CONSULT} target="_blank" rel="noopener noreferrer">לשיחה עם שיר <span aria-hidden="true">←</span></a></div>
          <ul className="academy-hero__details" aria-label="הלימודים באקדמיה"><li>קבוצות קטנות או אחת על אחת</li><li>ליווי גם אחרי הלימודים</li></ul>
        </div>
        <AcademyHeroVideo />
      </div>
    </section>

    <section className="academy-section academy-story">
      <div className="academy-container academy-split">
        <div><AcademyLabel>ללמוד מתוך הניסיון</AcademyLabel><h2>האקדמיה נולדה<br />מתוך הקליניקה.</h2><p>מה שנלמד כאן נבחן קודם על לקוחות אמיתיות, ומועבר הלאה בסבלנות ובדיוק.</p><p>כבר יותר משבע שנים שיר מכשירה נשים לאיפור קבוע, בקבוצות קטנות או באופן פרטני, עם דגש על עבודה מעשית.</p></div>
        <div className="academy-audience">
          <h3>למי מתאימים הלימודים?</h3>
          {[
            ["מתחילה מאפס", "אין צורך בניסיון קודם. ההכשרה בנויה שלב אחר שלב, עם ליווי אישי של שיר."],
            ["משנה כיוון מקצועי", "לנשים שמחפשות עצמאות, גמישות ומקצוע יצירתי."],
            ["כבר עוסקת בתחום", "למאפרות וקוסמטיקאיות שרוצות להעמיק טכניקה ולדייק את העבודה."],
          ].map(([title, text]) => <div key={title}><h3>{title}</h3><p>{text}</p></div>)}
        </div>
      </div>
    </section>

    <section className="academy-section academy-tracks" id="tracks">
      <div className="academy-container">
        <div className="academy-section-heading"><div><AcademyLabel>מסלולי הלימוד</AcademyLabel><h2>איך נוח לך ללמוד?</h2></div><p>שתי מסגרות, אותה תשומת לב.<br />לפרטים על משך ההכשרה ומועדי הפתיחה, ניתן לפנות בוואטסאפ.</p></div>
        <div className="academy-tracks__grid">
          {TRACKS.map(track => <article key={track.title}>
            <span className="academy-track-label">{track.label}</span><h3>{track.title}</h3>
            <div className="academy-track-copy">{track.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</div>
            <AcademyLink href={waLink(track.message)}>לפרטים על {track.title === "מסלול אישי" ? "המסלול האישי" : "המסלול הקבוצתי"}</AcademyLink>
          </article>)}
        </div>
        <aside className="academy-tracks__support" aria-labelledby="academy-support-title">
          <h3 id="academy-support-title">לא משנה באיזה מסלול תבחרי</h3>
          <p>לאורך כל הקורס וגם לאחר סיומו - תיהני מליווי מקצועי ואישי <strong>ללא הגבלת זמן!</strong></p>
        </aside>
      </div>
    </section>

    <section className="academy-section academy-syllabus">
      <div className="academy-container">
        <div>
          <AcademyLabel>מה תלמדי כאן</AcademyLabel><h2>מהשלב התיאורטי<br />לשלב המעשי</h2>
          <div className="academy-subjects">
            {SUBJECTS.map(([title, text], index) => {
              const open = subject === index;
              return <div key={title} className="academy-subject" data-open={open}>
                <h3><button type="button" id={`${id}-subject-${index}`} aria-expanded={open} aria-controls={`${id}-content-${index}`} onClick={() => setSubject(open ? null : index)}><span>{title}</span><span className="academy-plus" aria-hidden="true" /></button></h3>
                <div className="academy-subject__answer" id={`${id}-content-${index}`} role="region" aria-labelledby={`${id}-subject-${index}`} aria-hidden={!open} inert={!open}><div><p>{text}</p></div></div>
              </div>;
            })}
          </div>
          <p className="academy-small">את תוכנית הלימודים המפורטת אפשר לקבל בשיחה עם שיר.</p>
        </div>
      </div>
      <div className="academy-container">
        <aside className="academy-certification" aria-labelledby="academy-certification-title">
          <h3 id="academy-certification-title">מבחן מעשי והסמכה</h3>
          <p>בסיום ההכשרה מתקיים מבחן מעשי אישי, אחת על אחת, לבחינת הידע, המיומנות והשליטה בטכניקה הנלמדת. המבחן מאפשר להעריך את רמת הביצוע של כל תלמידה באופן פרטני, תוך מתן משוב מקצועי וממוקד לקראת יציאתה לדרך עצמאית.</p>
          <p className="academy-certification__support">והכי חשוב – הליווי לא מסתיים עם הקורס. כל בוגרת נהנית מליווי מקצועי ואישי <strong>ללא הגבלת זמן</strong>, גם לאחר סיום ההכשרה.</p>
        </aside>
      </div>
    </section>

    <section className="academy-section academy-mentor">
      <div className="academy-container academy-mentor__grid">
        <AcademyPhoto slot="ac-shir" caption="שיר לביא · מייסדת האקדמיה" />
        <div><AcademyLabel>ללמוד משיר</AcademyLabel><blockquote>״אני מלמדת כל תלמידה כמו שהייתי רוצה שילמדו אותי: מקרוב, בסבלנות, ובלי קיצורי דרך.״</blockquote></div>
      </div>
    </section>

    <section className="academy-section academy-gallery">
      <div className="academy-container">
        <div className="academy-section-heading"><div><AcademyLabel>מהאקדמיה</AcademyLabel><h2>טעימה מהקורסים.</h2></div><div className="academy-filters" role="group" aria-label="סינון תמונות האקדמיה">{FILTERS.map(([key, label]) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>)}</div></div>
        <ResponsiveCarousel key={filter} ariaLabel="גלריית האקדמיה" slideWidth="min(72vw, 280px)" desktopStyle={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "28px 22px" }}>
          {gallery.map(item => <AcademyPhoto key={item.slot} slot={item.slot as keyof typeof slotMap} caption={item.caption} />)}
        </ResponsiveCarousel>
      </div>
    </section>

    <section className="academy-section academy-testimonials">
      <div className="academy-container academy-split">
        <div><AcademyLabel>במילים שלהן</AcademyLabel><h2>מהאקדמיה,<br />לדרך שלהן.</h2><p>מאות תלמידות שהוכשרו מכל רחבי הארץ, מהצפון ועד הדרום. אלה כמה מהמילים שהן שלחו לשיר.</p></div>
        <div className="academy-testimonials__content">
          <div className="academy-testimonials__quote" aria-live="polite" aria-atomic="true"><figure key={quote}><blockquote>״{testimonial.q}״</blockquote><figcaption><strong>{testimonial.name}</strong><span>{testimonial.meta}</span></figcaption></figure></div>
          <div className="academy-testimonials__controls"><button type="button" aria-label="ההמלצה הקודמת" onClick={() => setQuote(current => (current - 1 + GRADUATE_TESTIMONIALS.length) % GRADUATE_TESTIMONIALS.length)}>→</button><span>{quote + 1} / {GRADUATE_TESTIMONIALS.length}</span><button type="button" aria-label="ההמלצה הבאה" onClick={() => setQuote(current => (current + 1) % GRADUATE_TESTIMONIALS.length)}>←</button></div>
        </div>
      </div>
    </section>

    <section className="academy-section academy-includes-section">
      <div className="academy-container">
        <div className="academy-section-heading"><div><AcademyLabel>מה כוללת ההכשרה</AcademyLabel><h2>מקצוע, לא סדנה.</h2></div><p>האקדמיה היא מסגרת להכשרה מקצועית מלאה — ידע, טכניקה וביטחון לצאת לדרך עצמאית.</p></div>
        <div className="academy-includes">
          {[
            ["חוברת לימוד מקיפה", "חוברת לימוד של כ־60 עמודים בעברית, שמלווה אותך לאורך הקורס וגם אחריו."],
            ["סילבוס מיקרובליידינג Silver", "תוכנית לימודים מובנית במיקרובליידינג, מהבסיס ועד לעבודה מעשית על מודליסטית."],
            ["תעודת סיום", "בסיום ההכשרה והמבחן המעשי האישי מקבלים תעודת סיום של האקדמיה."],
            ["ליווי ללא הגבלת זמן", "הליווי המקצועי והאישי של שיר ממשיך גם אחרי סיום הקורס — שאלות, התייעצויות וחיזוק הביטחון."],
          ].map(([title, text]) => <article key={title}><h3>{title}</h3><p>{text}</p></article>)}
        </div>
        <p className="academy-motto" dir="ltr">KNOWLEDGE • TECHNIQUE • CONFIDENCE</p>
        <p className="academy-motto" dir="ltr">More than Beauty, It&apos;s a Profession</p>
      </div>
    </section>

    <div className="treatment-page">
    <TreatmentFaq items={[
      { q: "צריך ניסיון קודם כדי להירשם?", a: "לא. ההכשרה בנויה שלב אחר שלב ומתאימה גם למתחילות מאפס, עם ליווי אישי של שיר לאורך כל הדרך." },
      { q: "מה ההבדל בין המסלול האישי לקבוצתי?", a: "במסלול האישי הלימודים מתקיימים אחת על אחת, בקצב שלך. במסלול הקבוצתי לומדים בקבוצות קטנות ואינטימיות, והמבחן המעשי בסיום מתקיים באופן פרטני. בשני המסלולים הליווי ממשיך גם אחרי הקורס." },
      { q: "כמה זמן נמשך הקורס ומתי הוא נפתח?", a: "משך ההכשרה ומועדי הפתיחה משתנים לפי המסלול. לפרטים מדויקים ולבדיקת התאמה, השאירי פרטים או כתבי לשיר בוואטסאפ." },
      { q: "מה מקבלים בסיום ההכשרה?", a: "תעודת סיום של האקדמיה, חוברת לימוד מקיפה, וליווי מקצועי ואישי ללא הגבלת זמן גם לאחר סיום הקורס." },
      { q: "איפה מתקיימים הלימודים?", a: "באקדמיה של שיר לביא בבאר שבע. הכתובת המדויקת נמסרת עם אישור ההרשמה." },
      { q: "איך נרשמים?", a: "מתחילות בשיחה אישית עם שיר: מכירות, בודקות איזה מסלול מתאים לך, ומקבלות את כל הפרטים. אפשר להשאיר פרטים בטופס או לכתוב בוואטסאפ." },
    ]} />

    <LeadForm defaultService="קורס מיקרובליידינג — האקדמיה" heading="רוצה לשמוע על הקורס?" intro="השאירי פרטים, ושיר תחזור אלייך לשיחה אישית על המסלולים ומועדי הפתיחה." />
    </div>

    <section className="academy-section academy-related">
      <div className="academy-container">
        <div className="academy-section-heading"><div><AcademyLabel>לפני שמחליטים</AcademyLabel><h2>להכיר את העבודה מקרוב</h2></div></div>
        <nav className="service-related__grid" aria-label="קישורים נוספים">
          <Link href="/microblading"><h3>מיקרובליידינג ואיפור קבוע</h3><p>השיטות, התהליך ועבודות מהקליניקה.</p><span>לפרטים <span aria-hidden="true">←</span></span></Link>
          <Link href="/brows"><h3>גלריית טיפולי הגבות</h3><p>לפני ואחרי מעבודות הקליניקה.</p><span>לפרטים <span aria-hidden="true">←</span></span></Link>
          <Link href="/removal"><h3>הסרת איפור קבוע בלייזר</h3><p>חלק מהידע המקצועי: להבין גם תיקון והסרה.</p><span>לפרטים <span aria-hidden="true">←</span></span></Link>
          <Link href="/articles/how-to-choose-microblading-course"><h3>איך בוחרים קורס מיקרובליידינג</h3><p>המדריך המלא: מה לבדוק לפני שנרשמים לקורס.</p><span>לקריאה <span aria-hidden="true">←</span></span></Link>
        </nav>
      </div>
    </section>

    <section className="academy-section academy-closing"><div className="academy-container"><AcademyLabel>הצעד הראשון שלך</AcademyLabel><h2>בואי נדבר על הלימודים.</h2><p>נכיר, נשמע איפה את היום ונבדוק יחד איזה מסלול מתאים לך.</p><AcademyLink href={CONSULT}>לשיחה עם שיר</AcademyLink></div></section>
  </div>;
}
