"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { GTM_ID, pushDataLayer, pushEvent } from "@/lib/analytics";
import { captureAttribution } from "@/lib/attribution";
import { browserCookieChoice } from "@/lib/consent";

const CONSENT_GRANTED = {
  analytics_storage: "granted",
  ad_storage: "granted",
  ad_user_data: "granted",
  ad_personalization: "granted",
} as const;

const CONSENT_DENIED = {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
} as const;

function applyConsent() {
  const choice = browserCookieChoice();
  if (!choice) return false;
  const state = choice === "analytics" ? CONSENT_GRANTED : CONSENT_DENIED;
  const gtagFn = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  if (typeof gtagFn === "function") {
    gtagFn("consent", "update", state);
  }
  pushDataLayer({ event: "consent_update", consent_state: state });
  return true;
}

export function Analytics() {
  const pathname = usePathname();

  // First-touch attribution snapshot (UTM / referrer / entry URL) on the
  // first page the visitor lands on, so lead forms later in the visit can
  // attach how she actually arrived. Runs once; capture is idempotent.
  useEffect(() => {
    captureAttribution();
  }, []);

  useEffect(() => {
    const onPreferences = () => {
      applyConsent();
    };
    window.addEventListener("shirlavy:cookie-preferences", onPreferences);
    if (!applyConsent()) {
      const timer = window.setInterval(() => {
        if (applyConsent()) window.clearInterval(timer);
      }, 500);
      const stop = window.setTimeout(() => window.clearInterval(timer), 60000);
      return () => {
        window.clearInterval(timer);
        window.clearTimeout(stop);
        window.removeEventListener("shirlavy:cookie-preferences", onPreferences);
      };
    }
    return () => window.removeEventListener("shirlavy:cookie-preferences", onPreferences);
  }, []);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.("a") as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute("href") || "";
      if (href.includes("wa.me/")) {
        let waText = "";
        try {
          waText = new URL(href).searchParams.get("text") || "";
        } catch {
          waText = "";
        }
        pushEvent("lead_whatsapp_click", {
          page_path: window.location.pathname,
          link_text: (anchor.textContent || "").trim().slice(0, 80),
          wa_text: waText.slice(0, 200),
        });
      } else if (href.startsWith("tel:")) {
        pushEvent("contact_click", { type: "phone", page_path: window.location.pathname });
      } else if (href.startsWith("mailto:")) {
        pushEvent("contact_click", { type: "email", page_path: window.location.pathname });
      }
    }

    function onSubmit(event: SubmitEvent) {
      const form = event.target as HTMLFormElement | null;
      if (!form || window.location.pathname !== "/contact") return;
      const subject = form.querySelector<HTMLSelectElement>("select")?.value || "";
      pushEvent("form_submit", { subject, page_path: window.location.pathname });
    }

    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
    };
  }, []);

  useEffect(() => {
    if (!pathname) return;
    // view_item is pushed by ProductDetails with the catalog product UUID (content_ids).
    if (pathname === "/checkout") {
      try {
        const raw = localStorage.getItem("shirlavy-cart");
        const cart = raw ? (JSON.parse(raw) as Array<{ productId?: string; name?: string; unitPrice?: number; quantity?: number }>) : [];
        const value = cart.reduce((sum, item) => sum + (Number(item.unitPrice) || 0) * (Number(item.quantity) || 0), 0);
        const contentIds = Array.from(new Set(cart.map((item) => item.productId || "").filter(Boolean)));
        pushEvent("begin_checkout", {
          value,
          currency: "ILS",
          content_ids: contentIds,
          content_type: "product",
          items: cart.map((item) => ({ item_id: item.productId || "", item_name: item.name || "", price: Number(item.unitPrice) || 0, quantity: Number(item.quantity) || 1 })),
        });
      } catch {
        pushEvent("begin_checkout", { currency: "ILS" });
      }
    }
  }, [pathname]);

  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',wait_for_update:2000});try{var m=document.cookie.match(/(?:^|; )sl_cookie_consent=([^;]*)/);if(m&&decodeURIComponent(m[1]).indexOf('analytics')>-1){gtag('consent','update',{analytics_storage:'granted',ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted'});}}catch(e){}(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`,
        }}
      />
      <noscript>
        <iframe
          src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
          height="0"
          width="0"
          style={{ display: "none", visibility: "hidden" }}
          title="Google Tag Manager"
        />
      </noscript>
    </>
  );
}
