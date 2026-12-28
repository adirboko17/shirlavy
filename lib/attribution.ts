// First-touch lead attribution (SEO/GEO engine, 2026-12-28).
//
// The FIRST time a visitor lands anywhere on the site we snapshot how she
// arrived — UTM parameters, the raw document.referrer and the full entry
// URL — into a first-party cookie (30 days) and mirror it in sessionStorage.
// Later navigation, however she moves around the site, never overwrites it:
// every lead form on the site attaches this snapshot to the CRM payload, so
// the CRM can derive the lead's real source (UTM / organic / referral /
// direct) instead of guessing from the page the form happened to be on.
//
// Client-only. No PII: campaign parameters, referrer and entry URL only.

export const ATTR_COOKIE = "sl_attr";
export const ATTR_STORAGE_KEY = "sl_attr";
export const ATTR_MAX_AGE = 30 * 24 * 60 * 60; // 30 days, first-party cookie

export type Attribution = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  gclid?: string;
  fbclid?: string;
  ttclid?: string;
  /** Full URL of the first page the visitor landed on (with its query). */
  landing_page?: string;
  /** Pathname of that entry page (kept for older consumers). */
  landing_path?: string;
  /** Raw document.referrer at first touch. */
  referrer?: string;
};

const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "gclid",
  "fbclid",
  "ttclid",
] as const;

function parseStored(raw: string | null | undefined): Attribution | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Attribution;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function readCookie(): Attribution | null {
  const row = document.cookie
    .split("; ")
    .find((r) => r.startsWith(`${ATTR_COOKIE}=`));
  if (!row) return null;
  try {
    return parseStored(decodeURIComponent(row.slice(ATTR_COOKIE.length + 1)));
  } catch {
    return null;
  }
}

function readSession(): Attribution | null {
  try {
    return parseStored(window.sessionStorage.getItem(ATTR_STORAGE_KEY));
  } catch {
    return null;
  }
}

function persist(attr: Attribution) {
  try {
    document.cookie = `${ATTR_COOKIE}=${encodeURIComponent(JSON.stringify(attr))}; path=/; max-age=${ATTR_MAX_AGE}; SameSite=Lax`;
  } catch {
    // Cookies may be unavailable; sessionStorage below still covers the visit.
  }
  try {
    window.sessionStorage.setItem(ATTR_STORAGE_KEY, JSON.stringify(attr));
  } catch {
    // Private mode / storage disabled: the cookie is the durable copy.
  }
}

function snapshotNow(): Attribution {
  const params = new URLSearchParams(window.location.search);
  const attr: Attribution = {
    landing_page: window.location.href.slice(0, 500),
    landing_path: window.location.pathname,
  };
  for (const key of UTM_KEYS) {
    const value = params.get(key);
    if (value) attr[key] = value.slice(0, 200);
  }
  if (document.referrer) attr.referrer = document.referrer.slice(0, 500);
  return attr;
}

/**
 * Returns the first-touch attribution, capturing it on first call.
 * An existing cookie wins over sessionStorage (it survives across sessions
 * for 30 days); sessionStorage restores the cookie when the cookie was
 * cleared mid-visit but the tab session is still the same first touch.
 */
export function captureAttribution(): Attribution {
  try {
    const fromCookie = readCookie();
    if (fromCookie) {
      // Keep the session mirror in step with the durable first touch.
      try {
        if (!window.sessionStorage.getItem(ATTR_STORAGE_KEY)) {
          window.sessionStorage.setItem(ATTR_STORAGE_KEY, JSON.stringify(fromCookie));
        }
      } catch {}
      return fromCookie;
    }
    const fromSession = readSession();
    if (fromSession) {
      persist(fromSession);
      return fromSession;
    }
    const fresh = snapshotNow();
    persist(fresh);
    return fresh;
  } catch {
    return {};
  }
}
