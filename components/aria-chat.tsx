"use client";

/**
 * ARIA — העוזרת הדיגיטלית של שיר לביא, צ'אטבוט מכוון ליד לאתר.
 * שיחה מודרכת בעברית RTL: שירות → כוונה (תור/פרטים/הזמנה) → שם → טלפון → הסכמה
 * → מעבר לוואטסאפ העסקי עם הודעה מוכנה + שליחת ליד ל-CRM אם הוגדר endpoint.
 * כללי תוכן קבועים: בלי מחירי RF (מחיר רק בייעוץ), בלי כתובת רחוב (רק באר שבע),
 * בלי הבטחות רפואיות. מדידה בלי שם/טלפון.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { waLink } from "@/lib/data";
import { pushEvent } from "@/lib/analytics";
import { captureAttribution } from "@/lib/attribution";
import { LEAD_SERVICES } from "@/lib/service-pages";

const LEAD_ENDPOINT = process.env.NEXT_PUBLIC_LEAD_ENDPOINT ?? "https://crm.shirlavy.co.il/api/leads";
const NUDGE_KEY = "aria_chat_nudged";
const DONE_KEY = "aria_chat_done";

type Step = "service" | "intent" | "name" | "phone" | "consent" | "done";
type Msg = { from: "aria" | "user"; text: string };

const INTENTS = [
  { id: "book", label: "לקבוע תור / בדיקת התאמה" },
  { id: "details", label: "לקבל פרטים ומחיר" },
  { id: "order", label: "להזמין מוצר מהחנות" },
] as const;

// תשובות חופשיות בסגנון שיר, מהשיחות: חם, ישיר, בלי פילטרים, בלי מחירי RF ובלי רחוב.
function ariaBrain(raw: string): { text: string; service?: string } {
  const t = raw.toLowerCase();
  const has = (...w: string[]) => w.some((x) => t.includes(x));
  if (has("rf", "מיצוק", "מתיחה", "צלוליט", "רפוי", "צלק", "אקנה", "בטן", "לידה"))
    return { service: "טיפולי RF לגוף REVÉRA", text: "אהובה, זה בדיוק מה ששיר מטפלת בו עם REVÉRA. מחיר אני לא נותנת בהודעה, כי זה תלוי באזור ובמצב העור. בייעוץ חינם שיר תראה אותך ותגיד לך בכנות מה מתאים וכמה טיפולים, בלי לחץ לקנות. רוצה שאקבע לך?" };
  if (has("הסרת איפור", "להסיר איפור", "איפור קבוע ישן", "תיקון גבות", "גבות כושלות", "פיגמנט"))
    return { service: "הסרת איפור קבוע בלייזר", text: "אפשר לתקן, אל תדאגי. הסרת איפור קבוע בלייזר אצל שיר היא 400 שקלים לטיפול, ובדרך כלל בין טיפול אחד לארבעה לפי עומק הפיגמנט. שלחי תמונה ברורה של הגבות בוואטסאפ ושיר תגיד לך בכנות מה אפשרי." };
  if (has("קורס", "ללמוד", "אקדמיה", "תלמידה", "הכשרה"))
    return { service: "קורס מיקרובליידינג — האקדמיה", text: "איזה כיף שאת חושבת על זה. האקדמיה של שיר היא אישית וקבוצתית, גם למתחילות בלי ניסיון, ולומדים בה גם שיווק עצמי ואותנטיות, לא רק טכניקה. הייעוץ חינם. רוצה ששיר תחזור אלייך עם כל הפרטים?" };
  if (has("לייזר", "שיער", "גילוח", "שעווה"))
    return { service: "הסרת שיער בלייזר LUMÉRA", text: "הסרת שיער בלייזר LUMÉRA אצל שיר היא לפי טיפול בודד, בלי סדרה שמחייבת אותך. ידית קפואה, וגם שיער בהיר מאוד אפשר לטפל. שיער לבן או אפור אין לייזר שמסיר, את זה אני אומרת ביושר. רוצה בדיקת התאמה?" };
  if (has("מיקרובליידינג", "גבות", "פודרה", "איפור קבוע"))
    return { service: "מיקרובליידינג ואיפור קבוע לגבות", text: "היי אהובה, בשמחה. מיקרובליידינג אצל שיר זה טבעי, עדין ומותאם לפנים שלך, לא גבות מצוירות. 800 שקלים לטיפול, שני טיפולים בהפרש של חודש. אם תרצי, שלחי תמונה ברורה של הגבות בלי איפור ושיר תגיד לך בכנות אם זה מתאים לך, או שעדיף פודרה." };
  if (has("יקר", "מחיר", "כמה עולה", "עלות"))
    return { text: "מבינה אותך. גבות זה הפנים שלך, לא משהו שעושים בזול ואחר כך מתקנים ביוקר. איפור קבוע לגבות 800 שקלים לטיפול, הסרת איפור קבוע 400 לטיפול. מחיר RF רק בייעוץ חינם, לפי האזור והחבילה. רוצה ייעוץ בלי התחייבות?" };
  if (has("כואב", "כאב", "מפחדת", "פחד"))
    return { text: "זה בסדר לפחד, כמעט כולן שואלות את זה. שיר עובדת עדין ומסבירה הכול לפני שמתחילים, ואם משהו לא מתאים לך היא תגיד לך בכנות. רוצה לדבר איתה קודם בוואטסאפ?" };
  if (has("איפה", "כתובת", "מגיעים", "חניה"))
    return { text: "הקליניקה בבאר שבע. הכתובת המדויקת נשלחת עם קביעת התור, כדי שתגיעי בדיוק למקום הנכון." };
  if (has("שעות", "פתוח", "מתי"))
    return { text: "ראשון עד חמישי 08:30 עד 18:00, שישי 08:30 עד 12:30. שבת סגור. רוצה שאבדוק לך תור?" };
  if (has("תור", "לקבוע", "פגישה", "ייעוץ"))
    return { text: "יאללה, נקבע. תשאירי לי שם וטלפון כאן למטה, או בחרי שירות, ואני מעבירה אותך לשיר בוואטסאפ עם הכול מוכן." };
  if (has("שיר", "לדבר איתה", "בעצמה"))
    return { text: "ברור, מעבירה אותך לשיר בוואטסאפ. תלחצי על הקישור למטה, היא עונה בעצמה." };
  if (has("היי", "שלום", "הלו"))
    return { text: "היי אהובה, אני ARIA, העוזרת הדיגיטלית של שיר לביא. ספרי לי מה מעניין אותך, גבות, לייזר, מיצוק או קורס, ואני אכוון אותך בכנות." };
  if (has("תודה"))
    return { text: "בשמחה נשמה. אם תרצי, אני כאן, ואפשר גם לעבור ישר לשיר בוואטסאפ." };
  return { text: "שמעתי אותך. כדי ששיר תחזור אלייך אישית עם תשובה מדויקת, בחרי שירות כאן או תשאירי שם וטלפון, ואני מעבירה אותך אליה בוואטסאפ עם ההודעה שלך." };
}

const INVITES = ["היי, אני ARIA. בואי נדבר?", "שאלה על גבות או לייזר? אני כאן", "מתלבטת? ספרי לי, בלי פילטרים"];

const FAQ: { q: string; a: string }[] = [
  {
    q: "איפה אתן נמצאות?",
    a: "הקליניקה בבאר שבע. הכתובת המדויקת נשלחת עם קביעת התור, כדי שתגיעי בדיוק למקום הנכון.",
  },
  {
    q: "מה שעות הפעילות?",
    a: "ראשון עד חמישי 08:30–18:00, שישי 08:30–12:30. שבת סגור.",
  },
  {
    q: "כמה עולה RF?",
    a: "מחיר RF נקבע בייעוץ, לפי האזור, מספר הטיפולים והחבילה שמתאימה לך. הייעוץ חינם ובלי התחייבות. רוצה שאקבע לך?",
  },
  {
    q: "איפור קבוע נראה טבעי?",
    a: "אצל שיר כן. טבעי, עדין ומותאם לפנים שלך, אחרי בדיקת התאמה. אפשר לשלוח תמונת גבות ברורה בוואטסאפ ולקבל חוות דעת ראשונית.",
  },
];

function validPhone(raw: string) {
  return /^0\d{8,9}$/.test(raw.replace(/[\s-]/g, ""));
}

export function AriaChat() {
  const [open, setOpen] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [step, setStep] = useState<Step>("service");
  const [service, setService] = useState("");
  const [intent, setIntent] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [freeText, setFreeText] = useState("");
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const [inviteIdx, setInviteIdx] = useState(0);
  const [showInvite, setShowInvite] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    { from: "aria", text: "היי, אני ARIA, העוזרת הדיגיטלית של שיר לביא. במה אפשר לעזור?" },
  ]);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const say = useCallback((from: Msg["from"], text: string) => {
    setMsgs((m) => [...m, { from, text }]);
  }, []);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, step, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open, step]);

  useEffect(() => {
    const t1 = window.setTimeout(() => setShowInvite(true), 2500);
    const iv = window.setInterval(() => setInviteIdx((i) => (i + 1) % INVITES.length), 6000);
    return () => { window.clearTimeout(t1); window.clearInterval(iv); };
  }, []);

  // Gentle exit-intent / dwell nudge, once per session, never after a lead.
  useEffect(() => {
    try {
      if (sessionStorage.getItem(NUDGE_KEY) || sessionStorage.getItem(DONE_KEY)) return;
    } catch {
      return;
    }
    const show = () => {
      try {
        sessionStorage.setItem(NUDGE_KEY, "1");
      } catch {}
      setNudge(true);
      pushEvent("aria_chat_nudge", { page_path: window.location.pathname });
    };
    const timer = window.setTimeout(show, 30000);
    const onLeave = (e: MouseEvent) => {
      if (e.clientY <= 8) show();
    };
    document.addEventListener("mouseleave", onLeave);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  useEffect(() => () => recognitionRef.current?.stop(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function openChat(source: string) {
    setOpen(true);
    setNudge(false);
    pushEvent("aria_chat_open", { source, page_path: window.location.pathname });
  }

  function submitFreeText(override?: string) {
    const text = (override ?? freeText).trim();
    if (!text) return;
    setFreeText("");
    say("user", text);
    setTyping(true);
    const reply = ariaBrain(text);
    window.setTimeout(() => {
      setTyping(false);
      say("aria", reply.text);
      if (reply.service && step === "service") {
        setService(reply.service);
        say("aria", "מה הכי מתאים לך עכשיו?");
        setStep("intent");
      }
    }, 900);
    pushEvent("aria_chat_freetext", { page_path: window.location.pathname });
  }

  // הקלטה קולית: תמלול עברית בדפדפן (Web Speech API) ונפילה חיננית לכתיבה.
  function toggleVoice() {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => Record<string, unknown>;
      webkitSpeechRecognition?: new () => Record<string, unknown>;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      say("aria", "הדפדפן שלך לא תומך בהקלטה קולית כאן, אבל אפשר לכתוב לי חופשי למטה, כמו בוואטסאפ, ואני עונה מיד.");
      inputRef.current?.focus();
      pushEvent("aria_chat_voice_unsupported", { page_path: window.location.pathname });
      return;
    }
    const rec = new Ctor() as {
      lang: string;
      interimResults: boolean;
      continuous: boolean;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
      onerror: ((e: { error?: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    rec.lang = "he-IL";
    rec.interimResults = true;
    rec.continuous = false;
    let finalText = "";
    rec.onresult = (e) => {
      let interim = "";
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      setFreeText((finalText + interim).trim());
    };
    rec.onerror = (e) => {
      setListening(false);
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        say("aria", "לא קיבלתי הרשאה למיקרופון, זה בסדר גמור. אפשר לכתוב לי למטה במקום.");
      } else if (e.error !== "aborted" && e.error !== "no-speech") {
        say("aria", "ההקלטה לא עבדה הפעם. נסי שוב, או כתבי לי למטה.");
      }
    };
    rec.onend = () => {
      setListening(false);
      recognitionRef.current = null;
      const text = finalText.trim();
      if (text) {
        pushEvent("aria_chat_voice", { page_path: window.location.pathname });
        submitFreeText(text);
      }
    };
    recognitionRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      say("aria", "ההקלטה לא נפתחה הפעם. אפשר לכתוב לי למטה במקום.");
    }
  }

  function pickService(s: string) {
    setService(s);
    say("user", s);
    if (s.includes("RF")) {
      say("aria", "בחירה מעולה. מחיר RF נקבע בייעוץ חינם לפי האזור והחבילה שמתאימה לך, בלי התחייבות.");
    }
    say("aria", "מה הכי מתאים לך עכשיו?");
    setStep("intent");
  }

  function pickIntent(id: string, label: string) {
    setIntent(label);
    say("user", label);
    if (id === "order") {
      say("aria", "מעולה. תשאירי שם וטלפון, ואעביר אותך לוואטסאפ להשלמת ההזמנה, או שתזמיני ישירות מהחנות.");
    } else if (id === "book") {
      say("aria", "יאללה, נקבע. איך קוראים לך?");
    } else {
      say("aria", "בשמחה. איך קוראים לך, כדי ששיר תחזור אלייך אישית?");
    }
    setStep("name");
  }

  function submitName() {
    if (name.trim().length < 2) return setError("נא למלא שם מלא");
    setError("");
    say("user", name.trim());
    say("aria", `נעים מאוד, ${name.trim().split(" ")[0]}. מה מספר הטלפון שלך?`);
    setStep("phone");
  }

  function submitPhone() {
    if (!validPhone(phone)) return setError("נא למלא מספר טלפון תקין");
    setError("");
    say("user", phone.trim());
    say("aria", "כמעט סיימנו. רק אישור קטן ליצירת קשר, ואני מעבירה אותך לשיר בוואטסאפ.");
    setStep("consent");
  }

  function finish() {
    if (!consent) return setError("נדרש אישור ליצירת קשר כדי להמשיך");
    setError("");
    const eventId =
      typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `aria-${Date.now()}`;
    // Measurement carries no name/phone — service and intent only.
    pushEvent("lead_submit", {
      event_id: eventId,
      service,
      intent,
      source: "aria_chat",
      page_path: window.location.pathname,
    });
    pushEvent("aria_chat_lead", { service, intent, page_path: window.location.pathname });
    if (LEAD_ENDPOINT) {
      try {
        void fetch(LEAD_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          keepalive: true,
          body: JSON.stringify({
            name: name.trim(),
            phone: phone.replace(/[\s-]/g, ""),
            service,
            message: `כוונה: ${intent} (צ'אטבוט ARIA באתר)`,
            consent_contact: true,
            consent_text_version: "v2-2026-12-26",
            event_id: eventId,
            page_path: window.location.pathname,
            source: "aria_chat",
            attribution: captureAttribution(),
          }),
        }).catch(() => undefined);
      } catch {
        // WhatsApp flow continues regardless of CRM availability.
      }
    }
    try {
      sessionStorage.setItem(DONE_KEY, "1");
    } catch {}
    say("aria", "הפרטים אצלי. מעבירה אותך עכשיו לוואטסאפ של שיר עם הודעה מוכנה, רק ללחוץ שליחה.");
    setStep("done");
    const waText = [
      `היי שיר, שמי ${name.trim()}.`,
      `הגעתי דרך ARIA באתר. מעוניינת ב: ${service}.`,
      `מטרה: ${intent}.`,
      `טלפון: ${phone.trim()}`,
    ].join("\n");
    window.open(waLink(waText), "_blank", "noopener,noreferrer");
  }

  return (
    <div className="aria-chat" dir="rtl">
      {nudge && !open ? (
        <button type="button" className="aria-chat__nudge" onClick={() => openChat("nudge")}>
          רגע לפני שאת יוצאת, יש לי משהו בשבילך
        </button>
      ) : null}

      {open ? (
        <section className="aria-chat__panel" role="dialog" aria-label="צ'אט עם ARIA, העוזרת הדיגיטלית של שיר לביא">
          <header className="aria-chat__head">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/aria-avatar.jpg" alt="ARIA, העוזרת הדיגיטלית של שיר לביא" width={48} height={48} />
            <div>
              <strong>ARIA</strong>
              <span>העוזרת הדיגיטלית של שיר לביא · באר שבע</span>
            </div>
            <button type="button" aria-label="סגירת הצ'אט" onClick={() => setOpen(false)}>
              ×
            </button>
          </header>

          <div className="aria-chat__body" ref={bodyRef} aria-live="polite">
            {msgs.map((m, i) => (
              <p key={i} className={`aria-chat__msg aria-chat__msg--${m.from}`}>
                {m.text}
              </p>
            ))}

            {typing ? <p className="aria-chat__msg aria-chat__msg--aria aria-chat__typing" aria-label="ARIA מקלידה"><span /><span /><span /></p> : null}

            {step === "service" ? (
              <div className="aria-chat__chips">
                {LEAD_SERVICES.filter((s) => s !== "אחר").map((s) => (
                  <button key={s} type="button" onClick={() => pickService(s)}>
                    {s}
                  </button>
                ))}
                {FAQ.map((f) => (
                  <button
                    key={f.q}
                    type="button"
                    className="aria-chat__chip--faq"
                    onClick={() => {
                      say("user", f.q);
                      say("aria", f.a);
                    }}
                  >
                    {f.q}
                  </button>
                ))}
              </div>
            ) : null}

            {step === "intent" ? (
              <div className="aria-chat__chips">
                {INTENTS.map((it) => (
                  <button key={it.id} type="button" onClick={() => pickIntent(it.id, it.label)}>
                    {it.label}
                  </button>
                ))}
              </div>
            ) : null}

            {step === "name" ? (
              <form
                className="aria-chat__form"
                onSubmit={(e) => {
                  e.preventDefault();
                  submitName();
                }}
              >
                <label>
                  שם מלא
                  <input ref={inputRef} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                </label>
                {error ? <span className="aria-chat__error">{error}</span> : null}
                <button type="submit">המשך</button>
              </form>
            ) : null}

            {step === "phone" ? (
              <form
                className="aria-chat__form"
                onSubmit={(e) => {
                  e.preventDefault();
                  submitPhone();
                }}
              >
                <label>
                  טלפון
                  <input
                    ref={inputRef}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    autoComplete="tel"
                    inputMode="tel"
                    dir="ltr"
                  />
                </label>
                {error ? <span className="aria-chat__error">{error}</span> : null}
                <button type="submit">המשך</button>
              </form>
            ) : null}

            {step === "consent" ? (
              <div className="aria-chat__form">
                <label className="aria-chat__consent">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                  מאשרת ששיר לביא תחזור אליי בטלפון ובוואטסאפ בנוגע לפנייה שלי.
                </label>
                <p className="aria-chat__fineprint">הפרטים שתמסרי (שם וטלפון) נאספים על ידי שיר לביא, אסתטיקה מתקדמת, באר שבע (בעלת השליטה במאגר), וישמשו ליצירת קשר ולקביעת ייעוץ בלבד. אין חובה חוקית למסור אותם; בלי טלפון לא נוכל לחזור אלייך. הפרטים לא יועברו לצדדים שלישיים אלא לספקי המערכות שמפעילים עבורנו את האתר והלקוחות, לצורך זה בלבד. עומדות לך זכות עיון במידע וזכות לבקש את תיקונו; לפנייה: office@shirlavy.co.il, ‎+972 50-244-4994. הסכמה נפרדת למסרים שיווקיים תתבקש בנפרד ואינה תנאי לקבלת השירות.</p>
                {error ? <span className="aria-chat__error">{error}</span> : null}
                <button type="button" onClick={finish}>
                  מעבר לוואטסאפ של שיר
                </button>
              </div>
            ) : null}

            {step === "done" ? (
              <div className="aria-chat__chips">
                <a href="/shop">לחנות המוצרים</a>
                <a
                  href={waLink("היי שיר, הגעתי דרך ARIA באתר ואשמח לפרטים.")}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  פתיחה חוזרת של וואטסאפ
                </a>
              </div>
            ) : null}
          </div>

          {step !== "done" ? (
            <form className="aria-chat__composer" onSubmit={(e) => { e.preventDefault(); submitFreeText(); }}>
              <button
                type="button"
                className={`aria-chat__mic${listening ? " aria-chat__mic--live" : ""}`}
                onClick={toggleVoice}
                aria-label={listening ? "עצירת הקלטה" : "הקלטה קולית ל-ARIA"}
                aria-pressed={listening}
                title={listening ? "מקליטה… לחצי לעצירה" : "הקליטי במקום לכתוב"}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
              <input value={freeText} onChange={(e) => setFreeText(e.target.value)} placeholder={listening ? "מקליטה… דברי חופשי" : "כתבי או הקליטי לי, כמו בוואטסאפ…"} aria-label="כתיבה חופשית ל-ARIA" />
              <button type="submit" aria-label="שליחה">שלחי</button>
            </form>
          ) : null}

          <footer className="aria-chat__foot">
            מעדיפה לדבר ישירות?{" "}
            <a href={waLink("היי שיר, אשמח לפרטים ובדיקת התאמה.")} target="_blank" rel="noopener noreferrer">
              וואטסאפ של שיר
            </a>
          </footer>
        </section>
      ) : (
        <div className="aria-chat__fabwrap">
          {showInvite ? (
            <button type="button" className="aria-chat__invite" onClick={() => openChat("invite")}>
              {INVITES[inviteIdx]}
            </button>
          ) : null}
          <button
            type="button"
            className="aria-chat__fab aria-chat__fab--alive"
            aria-label="פתיחת צ'אט עם ARIA, העוזרת הדיגיטלית של שיר לביא"
            onClick={() => openChat("fab")}
          >
            <span className="aria-chat__avatarwrap">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/aria-avatar.jpg" alt="" width={56} height={56} />
              <span className="aria-chat__online" aria-hidden="true" />
            </span>
            <span>שאלי את ARIA</span>
          </button>
        </div>
      )}
    </div>
  );
}
