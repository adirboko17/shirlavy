"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { shabbatSchedule } from "@/lib/shabbat";
import { lockPageScroll } from "@/lib/scroll-lock";
import { LegalLinks } from "./legal-controls";

type Props = {
  children: React.ReactNode;
  /** Computed on the server so SSR HTML already matches the closed/open state. */
  initialClosed: boolean;
  /** ISO timestamp of the next reopening (for the closure overlay). */
  opensAtIso: string;
  /** Allows the ?shabbat=1/0 preview override. Never true in production. */
  allowPreview: boolean;
};

/**
 * Renders the full page content on the server at all times (so crawlers and
 * users receive identical HTML), and layers a full-screen closure overlay
 * during Shabbat that blocks interaction. Commerce/lead actions are also
 * rejected server-side (see lib/shabbat-guard.ts).
 */
export function ShabbatGate({ children, initialClosed, opensAtIso, allowPreview }: Props) {
  const path = usePathname();
  const [closed, setClosed] = useState(initialClosed);
  const [opensAt, setOpensAt] = useState(() => new Date(opensAtIso));
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const preview = readPreview(allowPreview);
    let timer = 0;
    const tick = () => {
      window.clearTimeout(timer);
      const now = new Date();
      const schedule = shabbatSchedule(now);
      setOpensAt(schedule.opensAt);
      setClosed(preview === "open" ? false : preview === "shabbat" || schedule.closed);
      if (preview) return;
      const delay = Math.min(Math.max(schedule.changesAt.getTime() - now.getTime() + 400, 1000), 60 * 60 * 1000);
      timer = window.setTimeout(tick, delay);
    };
    tick();
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [allowPreview]);

  const showOverlay = closed && !path.startsWith("/policies/");

  useEffect(() => {
    const el = contentRef.current;
    if (el) el.inert = showOverlay;
    if (!showOverlay) return;
    return lockPageScroll();
  }, [showOverlay]);

  return (
    <>
      <div ref={contentRef} aria-hidden={showOverlay || undefined}>
        {children}
      </div>
      {showOverlay ? <ShabbatOverlay opensAt={opensAt} /> : null}
    </>
  );
}

function readPreview(allowPreview: boolean): "shabbat" | "open" | null {
  if (!allowPreview) return null;
  const value = new URLSearchParams(window.location.search).get("shabbat");
  if (value === "1") return "shabbat";
  if (value === "0") return "open";
  return null;
}

function ShabbatOverlay({ opensAt }: { opensAt: Date }) {
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jerusalem",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(opensAt);

  return (
    <div className="reno reno-overlay" role="dialog" aria-modal="true" aria-labelledby="shabbat-title">
      <img className="reno-mark" src="/assets/monogram-tone.png" alt="" aria-hidden />
      <span />
      <div className="reno-content">
        <Image className="reno-logo" src="/assets/logo-foil.png" alt="שיר לביא אסתטיקה מתקדמת" width={800} height={632} sizes="(max-width: 718px) 230px, (max-width: 906px) 32vw, 290px" />
        <div className="reno-rule" />
        <div className="reno-copy">
          <h2 id="shabbat-title">האתר שומר שבת</h2>
          <p>האתר ייפתח שוב בצאת השבת.</p>
          <p className="reno-when">
            בשעה <span dir="ltr">{time}</span>
          </p>
        </div>
      </div>
      <footer className="reno-foot">
        <LegalLinks />
        <span>קליניקת בוטיק לנשים · אקדמיה לאיפור קבוע</span>
        <span>© שיר לביא אסתטיקה מתקדמת</span>
      </footer>
    </div>
  );
}
