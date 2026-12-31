"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const STORAGE_KEY = "sale-popup-2026";

export function SalePopup() {
  const path = usePathname() || "/";
  const eligible = path === "/" || path === "/shop";
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!eligible) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      seen = true;
    }
    if (seen) return;
    const timer = window.setTimeout(() => setOpen(true), 700);
    return () => window.clearTimeout(timer);
  }, [eligible]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open ]);

  function close() {
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Private browsing can block session storage; closing still works for this view.
    }
    setOpen(false);
  }

  if (!open || !eligible) return null;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 95 }}>
      <button
        type="button"
        aria-label="סגירת חלון המבצע"
        onClick={close}
        style={{ position: "absolute", inset: 0, border: 0, background: "rgba(28,28,28,.52)", cursor: "pointer" }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="מבצע סוף שנה"
        style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: "min(400px, calc(100% - 32px))",
        }}
      >
        <button
          type="button"
          onClick={close}
          aria-label="סגירה"
          style={{
            position: "absolute",
            top: 8,
            insetInlineStart: 8,
            zIndex: 1,
            width: 38,
            height: 38,
            borderRadius: "50%",
            border: 0,
            background: "rgba(255,255,255,.92)",
            color: "#1C1C1C",
            fontSize: 22,
            lineHeight: 1,
            cursor: "pointer",
            boxShadow: "0 4px 14px rgba(41,37,34,.25)",
          }}
        >
          ×
        </button>
        <a href="/shop" aria-label="למבצע סוף השנה בחנות" style={{ display: "block" }}>
          <img
            src="/slots/sale-popup-2026.webp?v=20270103"
            alt="מבצע סוף שנה: 25% הנחה בקניית שני מוצרים על מגוון מוצרים, למשך 48 שעות בלבד, בתוקף עד 3.1.27"
            width={1072}
            height={1920}
            style={{ display: "block", width: "100%", height: "auto", maxHeight: "88svh", objectFit: "contain", borderRadius: 18 }}
          />
        </a>
      </div>
    </div>
  );
}
