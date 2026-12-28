"use client";

import Link from "next/link";
import Image from "next/image";
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useSite } from "@/lib/site";
import { ProductCard } from "./product-card";
import dynamic from "next/dynamic";
// Below-the-fold interactive sections: split into async chunks (SSR kept for the wall).
const StoreQuiz = dynamic(() => import("./store-quiz").then((m) => m.StoreQuiz));
const InstagramWall = dynamic(() => import("./instagram-wall").then((m) => m.InstagramWall));
import { GRADUATE_TESTIMONIALS } from "@/lib/content";
import { HOME_FAQ } from "@/lib/faq";
import type { InstagramWallData } from "@/lib/instagram";
import { INSTAGRAM_HANDLE, INSTAGRAM_PROFILE_URL } from "@/lib/data";
import { ResponsiveCarousel, ResultPhotoCard, Slot } from "./ui";

const TREATMENTS = [
  ["01", "מיקרובליידינג", "MICROBLADING", "הדמיית שיער בגבות בטכניקה טבעית, בכיוון צמיחת השערה.", "/microblading"],
  ["02", "הצללת פודרה ושיטה משולבת", "POWDER & COMBINATION", "מראה רך ומוגדר, בהתאמה למבנה הפנים ולסוג העור.", "/brows"],
  ["03", "הסרת איפור קבוע בלייזר", "LASER REMOVAL", "טיפול מותאם אישית להסרת איפור קבוע ישן, כושל או לא רצוי.", "/removal"],
  ["04", "הסרת שיער בלייזר LUMÉRA", "LASER HAIR REMOVAL", "טיפול בודד, בלי התחייבות לסדרה. אזור אחד, שלושה אזורים או גוף מלא.", "/laser-hair-removal"],
  ["05", "טיפולי RF REVÉRA", "RF & MICRONEEDLING", "מיצוק, צלוליט וסימני מתיחה לפנים ולגוף, בהתאמה אישית.", "/rf-body"],
] as const;

const ACADEMY = [
  ["מעל שבע שנות הוראה", "מעל שבע שנים של הכשרה והוראה לנשים בתחום האיפור הקבוע."],
  ["יחס אישי", "ליווי צמוד, קבוצות קטנות ואפשרות ללמידה פרטנית."],
  ["הכשרה מעשית", "עבודה בידיים כבר מהשלבים הראשונים, לצד שיר."],
  ["מאות תלמידות", "הכשרה לנשים מהצפון ועד הדרום."],
];

const INTRO_KEY = "sl-intro";

export function HomePage({ instagram }: { instagram: InstagramWallData }) {
  const { products, width } = useSite();
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoPausedByUser = useRef(false);
  const introSkip = useRef(false);
  const introGone = useRef(false);
  const introStarted = useRef(0);
  const dismissIntro = useRef(() => {});
  const [playing, setPlaying] = useState(false);
  const [vOk, setVOk] = useState<boolean | null>(null);
  const [intro, setIntro] = useState(true);
  const [introLeave, setIntroLeave] = useState(false);
  const [t, setT] = useState(0);
  const [mobileTreatment, setMobileTreatment] = useState<number | null>(0);
  const [videoReady, setVideoReady] = useState(false);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const narrow = (width || 1200) < 760;
  const mobile = (width || 1200) < 760;

  useLayoutEffect(() => {
    introStarted.current = performance.now();
    try {
      if (sessionStorage.getItem(INTRO_KEY) === "1") {
        introSkip.current = true;
        setIntro(false);
      }
    } catch {
      // Private browsing can block session storage. The intro still closes when the video is ready.
    }
  }, []);

  dismissIntro.current = () => {
    if (introSkip.current || introGone.current) return;
    introGone.current = true;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const minimum = reduce ? 0 : 250;
    const wait = Math.max(0, minimum - (performance.now() - introStarted.current));
    window.setTimeout(() => {
      try { sessionStorage.setItem(INTRO_KEY, "1"); } catch { /* ignore */ }
      setIntroLeave(true);
      window.setTimeout(() => setIntro(false), reduce ? 0 : 180);
    }, wait);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => dismissIntro.current(), 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!intro) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => dismissIntro.current(), 20000);
    return () => {
      document.body.style.overflow = previous;
      window.clearTimeout(timer);
    };
  }, [intro]);

  useEffect(() => {
    let timer = 0;
    let idleId = 0;
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      cleanup();
      // Pick exactly one file at activation time. The media attribute on
      // <source> inside <video> is unreliable (PageSpeed showed the desktop
      // file downloading on mobile), so never render both sources.
      setVideoSrc(window.matchMedia("(max-width: 759px)").matches ? "/assets/hero-video.mp4" : "/assets/hero-video-desktop.mp4");
      setVideoReady(true);
    };
    const cleanup = () => {
      window.removeEventListener("load", onLoad);
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("scroll", start);
      if (idleId && "cancelIdleCallback" in window) (window as unknown as { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(idleId);
      window.clearTimeout(timer);
    };
    const onLoad = () => {
      // Desktop keeps the previous behaviour (video shortly after load).
      // On mobile the hero image is the LCP element: keep the 1.4MB video off
      // the network until the browser is idle (or the user interacts), so it
      // cannot compete with the LCP image on throttled connections.
      if (window.matchMedia("(max-width: 759px)").matches) {
        const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
        if (ric) {
          idleId = ric(start, { timeout: 4000 });
        } else {
          timer = window.setTimeout(start, 3000);
        }
        window.addEventListener("pointerdown", start, { once: true, passive: true });
        window.addEventListener("scroll", start, { once: true, passive: true });
      } else {
        timer = window.setTimeout(start, 500);
      }
    };
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
    return cleanup;
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoReady) return;
    let playPending = false;
    let disposed = false;
    const tryPlay = () => {
      if (disposed || playPending || videoPausedByUser.current || document.hidden || !video.paused) return;
      // Set the DOM properties as well as the JSX attributes before requesting autoplay.
      video.defaultMuted = true;
      video.muted = true;
      video.playsInline = true;
      playPending = true;
      void video.play().then(() => {
        if (!video.paused) dismissIntro.current();
      }).catch(() => {
        // A browser may require a user gesture. Keep the poster and retry on interaction.
        dismissIntro.current();
      }).finally(() => { playPending = false; });
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) tryPlay();
    });
    observer.observe(video);
    video.addEventListener("canplay", tryPlay);
    document.addEventListener("visibilitychange", tryPlay);
    window.addEventListener("pageshow", tryPlay);
    document.addEventListener("pointerup", tryPlay, { passive: true });
    document.addEventListener("touchend", tryPlay, { passive: true });
    document.addEventListener("keydown", tryPlay);
    video.load();
    tryPlay();
    return () => {
      disposed = true;
      observer.disconnect();
      video.removeEventListener("canplay", tryPlay);
      document.removeEventListener("visibilitychange", tryPlay);
      window.removeEventListener("pageshow", tryPlay);
      document.removeEventListener("pointerup", tryPlay);
      document.removeEventListener("touchend", tryPlay);
      document.removeEventListener("keydown", tryPlay);
    };
  }, [videoReady]);

  const featured = [...products].sort((a, b) => a.rank - b.rank).slice(0, 4);
  const shade = narrow
    ? "linear-gradient(to top,rgba(28,20,14,.88) 0%,rgba(28,20,14,.7) 40%,rgba(28,20,14,.25) 70%,rgba(28,20,14,.4) 100%)"
    : "linear-gradient(to top,rgba(28,20,14,.72) 0%,rgba(28,20,14,.28) 45%,rgba(28,20,14,.18) 70%,rgba(28,20,14,.42) 100%)";

  return (
    <div className="home-page">
      <section style={{ padding: 0 }}>
        <div
          className="home-hero"
          style={{
            position: "relative",
            overflow: "hidden",
            background: "#8F6A4B",
            height: narrow ? "min(72svh,620px)" : "clamp(560px,78svh,760px)",
            color: "#fff",
            isolation: "isolate",
          }}
        >
          <video
            ref={videoRef}
            autoPlay
            muted
            loop
            playsInline
            preload="none"
            aria-hidden
            controls={false}
            disablePictureInPicture
            onPlaying={() => { setVOk(true); setPlaying(true); dismissIntro.current(); }}
            onPause={() => setPlaying(false)}
            onError={() => { setVOk(false); setPlaying(false); dismissIntro.current(); }}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", zIndex: 0, opacity: vOk === true ? 1 : 0, pointerEvents: "none", transition: "opacity 1.2s ease" }}
          >
            {videoReady && videoSrc ? <source src={videoSrc} type="video/mp4" /> : null}
          </video>
          <div aria-hidden style={{ position: "absolute", inset: 0, zIndex: 1, background: shade }} />
          {vOk !== true ? <div className="home-hero-fallback" aria-hidden><Slot id="home-hero-main" priority sizes="100vw" alt="שיר לביא, איפור קבוע לגבות בבאר שבע" /></div> : null}
          <div className="home-hero__copy" style={{ position: "absolute", inset: "auto 0 0 0", zIndex: 2, padding: "0 clamp(20px,4.5vw,64px) clamp(32px,6vh,64px)", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 24 }}>
            <h1 style={{ margin: 0, fontWeight: 200, fontSize: "clamp(42px,6.4vw,100px)", lineHeight: 0.94, letterSpacing: "-.045em", textWrap: "balance", color: "#fff" }}>
              שיר לביא. איפור קבוע, הסרת שיער בלייזר, מיצוק העור ואקדמיה בבאר שבע.
              <br />
              <span style={{ fontWeight: 500 }}>בדיוק שלך.</span>
            </h1>
            <div style={{ display: "flex", flexDirection: "column", gap: 24, alignItems: "flex-start", maxWidth: 460 }}>
              <p style={{ margin: 0, fontSize: "clamp(15px,1.2vw,17px)", lineHeight: 1.75, color: "#fff", textWrap: "pretty" }}>
                קליניקת בוטיק לאיפור קבוע ואסתטיקה מתקדמת, לצד אקדמיה מקצועית להכשרת הדור הבא של נשות המקצוע.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 22 }}>
                <Link href="/brows" className="pill white-pill">
                  גלי את הטיפולים <span aria-hidden>←</span>
                </Link>
                <Link href="/academy" className="text-link light">
                  הכירי את האקדמיה
                </Link>
              </div>
            </div>
          </div>
          {vOk !== false ? (
            <button
              type="button"
              aria-label={playing ? "עצירת הסרטון" : "הפעלת הסרטון"}
              onClick={() => {
                const v = videoRef.current;
                if (!v) return;
                if (!videoReady) { setVideoSrc(window.matchMedia("(max-width: 759px)").matches ? "/assets/hero-video.mp4" : "/assets/hero-video-desktop.mp4"); setVideoReady(true); return; }
                if (v.paused) {
                  videoPausedByUser.current = false;
                  v.muted = true;
                  void v.play().catch(() => setPlaying(false));
                } else {
                  videoPausedByUser.current = true;
                  v.pause();
                }
              }}
              className="play"
              style={{ zIndex: 2 }}
            >
              {playing ? "❚❚" : "▶"}
            </button>
          ) : null}
        </div>
      </section>

      <section className="home-results">
        <div style={{ maxWidth: 1240, margin: "0 auto", display: "flex", flexDirection: "column", gap: "clamp(28px,4vw,48px)" }}>
          <div>
            <h2 style={{ margin: 0, fontWeight: 200, fontSize: "clamp(36px,4.6vw,68px)", lineHeight: 1.02, letterSpacing: "-.035em" }}>לפני ואחרי</h2>
            <p style={{ margin: "16px 0 0", fontSize: "clamp(15px,1.2vw,17px)", lineHeight: 1.75, color: "#5A5A5A", maxWidth: 480 }}>מגוון טיפולי הדמיית שיער בגבות בהתאמה אישית לכל לקוחה ובהתאם לתוצאה שרוצה להשיג.</p>
          </div>
          <ResponsiveCarousel
            ariaLabel="לפני ואחרי"
            slideWidth="min(88vw, 360px)"
            desktopStyle={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,240px),1fr))", gap: "clamp(12px,1.6vw,20px)" }}
          >
            <ResultPhotoCard slotId="home-ba-1" ratio="1/1" caption="מיקרובליידינג" />
            <ResultPhotoCard slotId="home-ba-2" ratio="1/1" caption="שיטה משולבת" />
            <ResultPhotoCard slotId="home-ba-3" ratio="1/1" caption="מיקרובליידינג" />
            <ResultPhotoCard slotId="home-ba-4" ratio="1/1" caption="שיטה משולבת" />
          </ResponsiveCarousel>
        </div>
      </section>

      <section className="home-treatments" id="home-treatments">
        <div className="home-container">
          <HomeSectionLabel>הטיפולים בקליניקה</HomeSectionLabel>
          <div className="home-section-heading">
            <h2>טיפולים בהתאמה אישית</h2>
            <p>כל טיפול נבנה סביב מבנה הפנים, סוג העור והמראה שאת אוהבת.</p>
          </div>
          <div className="home-treatments__layout">
            <div className="home-treatments__list">
              {TREATMENTS.map((item, i) => mobile ? <Fragment key={item[0]}>
                <button type="button" className="home-treatment home-treatment--selector" data-active={mobileTreatment === i}
                  aria-expanded={mobileTreatment === i} aria-controls={`home-treatment-preview-${i}`} onClick={() => setMobileTreatment(current => current === i ? null : i)}>
                  <span className="home-treatment__copy"><span className="home-treatment__title">{item[1]}</span><span className="home-treatment__description">{item[3]}</span></span>
                  <span className="home-treatment__arrow" aria-hidden>{mobileTreatment === i ? "−" : "+"}</span>
                </button>
                <div id={`home-treatment-preview-${i}`} hidden={mobileTreatment !== i}>
                  {mobileTreatment === i ? <figure className="home-treatment-photo home-treatment-photo--mobile">
                    <div className="home-treatment-photo__frame">
                      {i >= 3 ? <div className="home-treatment-logo"><Image src="/assets/logo-gold.png" alt="" width={250} height={197} sizes="250px" /><span className="home-treatment-logo__soon">בקרוב</span></div>
                        : <Slot id={"home-tr-" + (i + 1)} placeholder={item[1]} fit="cover" />}
                    </div>
                    <figcaption><Link href={item[4]} className="home-text-link" aria-label={`למידע על ${item[1]}`}>למידע על הטיפול <span aria-hidden>←</span></Link></figcaption>
                  </figure> : null}
                </div>
              </Fragment> : <Link
                key={item[0]} href={item[4]} className="home-treatment" data-active={t === i}
                onMouseEnter={() => setT(i)} onFocus={() => setT(i)}
              >
                <span className="home-treatment__copy"><span className="home-treatment__title">{item[1]}</span><span className="home-treatment__description">{item[3]}</span></span>
                <span className="home-treatment__arrow" aria-hidden>←</span>
              </Link>)}
            </div>
            {!mobile ? <figure className="home-treatment-photo">
              <div className="home-treatment-photo__frame">
                {TREATMENTS.map((item, i) => <div key={item[0]} className="home-treatment-photo__slide" data-active={t === i} aria-hidden={t !== i}>
                  {i >= 3 ? (
                    <div className="home-treatment-logo">
                      <Image src="/assets/logo-gold.png" alt="" width={250} height={197} sizes="250px" />
                      <span className="home-treatment-logo__soon">בקרוב</span>
                    </div>
                  ) : (
                    <Slot id={"home-tr-" + (i + 1)} placeholder={item[1]} fit="cover" />
                  )}
                </div>)}
              </div>
              <figcaption>{TREATMENTS[t][1]}</figcaption>
            </figure> : null}
          </div>
        </div>
      </section>

      <section className="home-articles" id="home-articles">
        <div className="home-container">
          <HomeSectionLabel>מדריכים מהקליניקה</HomeSectionLabel>
          <div className="home-section-heading">
            <h2>לקרוא לפני שמחליטים</h2>
            <p>מדריכים מקצועיים מהקליניקה — בלי הבטחות ובלי קיצורי דרך.</p>
          </div>
          <div className="home-articles__grid">
            <Link href="/articles/rf-skin-tightening-beersheba" className="home-article-link"><h3>מיצוק עור ב־RF בבאר שבע — המדריך המלא</h3><p>איך RF ומיקרונידלינג בונים קולגן מחדש, ולמי הטיפול מתאים.</p><span>לקריאה <span aria-hidden>←</span></span></Link>
            <Link href="/articles/laser-hair-removal-beersheba" className="home-article-link"><h3>הסרת שיער בלייזר — המדריך המלא</h3><p>איך לייזר דיודה מסיר שיער, כמה טיפולים צריך ואיך מתכוננים.</p><span>לקריאה <span aria-hidden>←</span></span></Link>
            <Link href="/articles/how-to-choose-microblading-course" className="home-article-link"><h3>איך בוחרים קורס מיקרובליידינג</h3><p>שבעה דברים לבדוק לפני שנרשמים לקורס איפור קבוע.</p><span>לקריאה <span aria-hidden>←</span></span></Link>
          </div>
          <Link href="/articles" className="home-text-link">לכל המאמרים והמדריכים <span aria-hidden>←</span></Link>
        </div>
      </section>

      <section className="home-academy" id="home-academy">
        <figure className="home-academy__photo">
          <div><Slot id="home-academy-1" placeholder="תלמידות בהכשרה" /></div>
        </figure>
        <div className="home-academy__copy">
          <HomeSectionLabel>האקדמיה של שיר לביא</HomeSectionLabel>
          <h2>המקצוע שלך.<br /><span>העתיד שלך.</span></h2>
          <p className="home-academy__intro">אקדמיה לאיפור קבוע שבה כל תלמידה לומדת ישירות משיר, עם יחס אישי ותרגול מעשי.</p>
              <div className="home-academy__values">
                {ACADEMY.map(([title, text]) => <div className="home-academy__value" key={title}>
                  <span className="home-academy__check" aria-hidden>
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                      <circle cx="9" cy="9" r="7.25" stroke="currentColor" strokeWidth="1.2" />
                      <path d="M5.2 9.15 7.7 11.6 12.8 6.55" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <div><h3>{title}</h3><p>{text}</p></div>
                </div>)}
              </div>
          <Link href="/academy" className="home-button home-button--ivory">בואי להכיר את האקדמיה <span aria-hidden>←</span></Link>
        </div>
      </section>

      <section className="home-shop">
        <div style={{ maxWidth: 1240, margin: "0 auto", display: "flex", flexDirection: "column", gap: "clamp(28px,4vw,48px)" }}>
          <HomeSectionLabel>החנות</HomeSectionLabel>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 16 }}>
            <h2 style={{ margin: 0, fontWeight: 200, fontSize: "clamp(36px,4.6vw,68px)", lineHeight: 1.02, letterSpacing: "-.035em" }}>חנות המוצרים שלי</h2>
            <Link href="/shop" className="text-link">לכל המוצרים <span aria-hidden>←</span></Link>
          </div>
          {featured.length === 0 ? (
            <p style={{ margin: 0, color: "#5A5A5A" }}>המוצרים מהחנות יופיעו כאן.</p>
          ) : mobile ? (
            <ResponsiveCarousel ariaLabel="מוצרים מומלצים" slideWidth="min(60vw, 230px)">
              {featured.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </ResponsiveCarousel>
          ) : (
            <div className="hscroll">
              {featured.map((p) => (
                <div key={p.id} style={{ scrollSnapAlign: "start", minWidth: 0 }}>
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="home-testimonials">
        <div className="home-container">
          <HomeSectionLabel>במילים שלהן</HomeSectionLabel>
          <div className="home-section-heading"><h2>מה אומרות הבוגרות</h2><Link href="/academy" className="home-text-link">עוד מהאקדמיה <span aria-hidden>←</span></Link></div>
          <ResponsiveCarousel ariaLabel="המלצות בוגרות" slideWidth="100%" desktopStyle={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "clamp(24px,4vw,56px)" }}>
            {GRADUATE_TESTIMONIALS.slice(0, 3).map((item) => <blockquote className="home-quote" key={item.name}>
              <span className="home-quote__mark" aria-hidden>“</span>
              <p>{item.q}</p>
              <footer><strong>{item.name}</strong><span>{item.meta}</span></footer>
            </blockquote>)}
          </ResponsiveCarousel>
        </div>
      </section>

      <section className="home-faq" id="home-faq">
        <div className="home-container">
          <HomeSectionLabel>שאלות ותשובות</HomeSectionLabel>
          <div className="home-section-heading">
            <h2>שואלות אותנו הרבה</h2>
            <p>תשובות קצרות וישרות, לפני שמתקשרות. נשאר משהו לא ברור? הייעוץ חינם.</p>
          </div>
          <div className="home-faq__grid">
            {HOME_FAQ.map((item) => <article className="home-faq__item" key={item.q}>
              <h3>{item.q}</h3>
              <p>{item.a}</p>
            </article>)}
          </div>
        </div>
      </section>

      <StoreQuiz />

      <section className="home-community">
        <div style={{ maxWidth: 1240, margin: "0 auto", display: "flex", flexDirection: "column", gap: "clamp(28px,4vw,48px)" }}>
          <HomeSectionLabel>הקהילה</HomeSectionLabel>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 20 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 8 }}>
              <h2 style={{ margin: 0, fontWeight: 200, fontSize: "clamp(36px,4.6vw,68px)", lineHeight: 1.02, letterSpacing: "-.035em" }}>עקבי אחרינו</h2>
              <a href={instagram.profileUrl || INSTAGRAM_PROFILE_URL} target="_blank" rel="noopener noreferrer" dir="ltr" className="ig-handle">
                {instagram.handle || INSTAGRAM_HANDLE}
              </a>
            </div>
            <a href={instagram.profileUrl || INSTAGRAM_PROFILE_URL} target="_blank" rel="noopener noreferrer" className="pill gold">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                <rect x="3.5" y="3.5" width="17" height="17" rx="5" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="12" cy="12" r="3.8" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="17.2" cy="6.8" r="1" fill="currentColor" />
              </svg>
              עקבי באינסטגרם
            </a>
          </div>
          <InstagramWall posts={instagram.posts} />
        </div>
      </section>
      {intro ? <div className={introLeave ? "home-intro home-intro--leave" : "home-intro"} aria-hidden="true"><img className="home-intro__mark" src="/assets/monogram-tone.png" alt="" /><div className="home-intro__brand"><Image className="home-intro__logo" src="/assets/logo-foil.png" alt="" width={800} height={632} sizes="(max-width: 411px) 68vw, 280px" priority /><span className="home-intro__line" /></div></div> : null}
    </div>
  );
}

function HomeSectionLabel({ children }: { children: ReactNode }) {
  return <div className="home-section-label">{children}</div>;
}
