"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { GTM_ID, pushDataLayer, pushEvent } from "@/lib/analytics";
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
    if (pathname.startsWith("/shop/") && pathname.length > "/shop/".length) {
      pushEvent("view_item", { item_id: decodeURIComponent(pathname.slice("/shop/".length)), page_path: pathname });
    }
    if (pathname === "/checkout") {
      try {
        const raw = localStorage.getItem("shirlavy-cart");
        const cart = raw ? (JSON.parse(raw) as Array<{ name?: string; unitPrice?: number; quantity?: number }>) : [];
        const value = cart.reduce((sum, item) => sum + (Number(item.unitPrice) || 0) * (Number(item.quantity) || 0), 0);
        pushEvent("begin_checkout", {
          value,
          currency: "ILS",
          items: cart.map((item) => ({ item_name: item.name || "", price: Number(item.unitPrice) || 0, quantity: Number(item.quantity) || 1 })),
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
