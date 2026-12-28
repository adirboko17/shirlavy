import { NextResponse, type NextRequest } from "next/server";
import { findShopProduct, productSlug } from "@/lib/shop-model";
import { loadShop, recordEvent, requestHostname, storefrontHostname } from "@/lib/storely";
import { ATTR_COOKIE, createVisitorKey, readAttr, validVisitorKey, VISITOR_COOKIE, visitorCookieOptions } from "@/lib/visitor";
import { allowsAnalytics, CONSENT_COOKIE } from "@/lib/consent";

function place(value: string | null) {
  const raw = value?.trim() ?? "";
  if (!raw) return "";
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function referrerHost(value: string | null) {
  if (!value) return "";
  try {
    return new URL(value).host.toLowerCase();
  } catch {
    return "";
  }
}

function isPrefetch(request: NextRequest) {
  if (request.headers.get("next-router-prefetch") === "1") return true;
  if (request.headers.get("x-middleware-prefetch") === "1") return true;
  const purpose = `${request.headers.get("purpose") ?? ""} ${request.headers.get("sec-purpose") ?? ""}`;
  return purpose.includes("prefetch");
}

const PRODUCT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Permanent (308) redirects for old-structure URLs that still get search
// demand but end in a live 404 (indexation investigation, 2026-12-28).
// Keys are DECODED pathnames without a trailing slash; destinations are the
// closest live pages in the current structure. /medical-aesthetics is not
// here: it already redirects from its own page (PR #66).
// Permanently removed services (Noam's decision, 2026-12-28): the business
// has no lips service (PMU is brows only), so /lips answers 410 Gone instead
// of redirecting to an unrelated page.
const GONE_PATHS = new Set(["/lips"]);

const LEGACY_REDIRECTS: Record<string, string> = {
  "/articles/microblading-needle-types": "/articles/how-to-choose-pmu-needles",
  "/articles/how-to-choose-microblading-needles": "/articles/how-to-choose-pmu-needles",
  "/articles/laser-hair-removal-guide": "/articles/laser-hair-removal-beersheba",
  "/articles/pmu-removal-laser-guide": "/articles/pmu-removal-laser-beersheba",
  "/articles/pmu-removal-guide": "/articles/pmu-removal-laser-beersheba",
  "/articles/microblading-course-guide": "/articles/microblading-course-syllabus-beersheba",
  "/articles/permanent-makeup-guide": "/articles/pmu-brows-beersheba",
  "/laser": "/laser-hair-removal",
  "/shop/microblading-pigment": "/shop/קרם-פיגמנט-למיקרובליידינג",
  "/shop/microblading-needles": "/shop/מחטים-למיקרובליידינג",
  "/מיקרובליידינג": "/microblading",
  "/product/מחטים-למיקרובליידינג": "/shop/מחטים-למיקרובליידינג",
};

function goneResponse(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  let pathname = request.nextUrl.pathname;
  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const key = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (!GONE_PATHS.has(key)) return null;
  return new NextResponse(null, { status: 410 });
}

function legacyRedirect(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  let pathname = request.nextUrl.pathname;
  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const key = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const destination = LEGACY_REDIRECTS[key];
  if (!destination) return null;
  const url = request.nextUrl.clone();
  url.pathname = destination;
  url.search = "";
  return NextResponse.redirect(url, 308);
}

async function productRedirect(request: NextRequest) {
  const match = request.nextUrl.pathname.match(/^\/shop\/([^/]+)$/);
  if (!match || (request.method !== "GET" && request.method !== "HEAD")) return null;
  let segment = match[1];
  try {
    segment = decodeURIComponent(segment);
  } catch {
    return null;
  }
  if (!PRODUCT_ID.test(segment)) return null;
  const shop = await loadShop(request.headers.get("host"));
  const product = findShopProduct(shop.products, segment);
  if (!product) return null;
  const canonical = productSlug(product, shop.products);
  if (canonical === segment) return null;
  const url = request.nextUrl.clone();
  url.pathname = `/shop/${canonical}`;
  return NextResponse.redirect(url, 308);
}

export async function middleware(request: NextRequest) {
  const gone = goneResponse(request);
  if (gone) return gone;
  const legacy = legacyRedirect(request);
  if (legacy) return legacy;
  const redirected = await productRedirect(request);
  if (redirected) return redirected;
  const response = NextResponse.next();
  // No optional tracking or attribution until an explicit choice is present.
  if (!allowsAnalytics(request.cookies.get(CONSENT_COOKIE)?.value)) {
    if (request.cookies.has(ATTR_COOKIE)) response.cookies.delete(ATTR_COOKIE);
    return response;
  }
  const secure = request.nextUrl.protocol === "https:";
  const current = request.cookies.get(VISITOR_COOKIE)?.value;
  const visitorKey = validVisitorKey(current) ? current : createVisitorKey();
  if (!validVisitorKey(current)) {
    response.cookies.set(VISITOR_COOKIE, visitorKey, visitorCookieOptions(secure));
  }

  const host = requestHostname(request.headers.get("host"));
  const landing = readAttr(request.cookies.get(ATTR_COOKIE)?.value);
  const querySource = request.nextUrl.searchParams.get("utm_source")?.slice(0, 120) ?? "";
  const queryMedium = request.nextUrl.searchParams.get("utm_medium")?.slice(0, 120) ?? "";
  const queryCampaign = request.nextUrl.searchParams.get("utm_campaign")?.slice(0, 120) ?? "";
  const external = referrerHost(request.headers.get("referer"));
  const sameSite = !external || external === host || external.endsWith(`.${host}`);
  const nextAttr = {
    referrer: landing.referrer || (sameSite ? "" : external),
    utmSource: querySource || landing.utmSource,
    utmMedium: queryMedium || landing.utmMedium,
    utmCampaign: queryCampaign || landing.utmCampaign,
  };
  if (JSON.stringify(nextAttr) !== JSON.stringify(landing)) {
    response.cookies.set(ATTR_COOKIE, JSON.stringify(nextAttr), { ...visitorCookieOptions(secure), httpOnly: false });
  }

  if (request.method === "GET" && !isPrefetch(request) && request.headers.get("rsc") === "1" && storefrontHostname(host)) {
    const path = request.nextUrl.pathname || "/";
    const country = place(request.headers.get("x-vercel-ip-country"));
    const city = place(request.headers.get("x-vercel-ip-city"));
    try {
      await recordEvent({
        analyticsAllowed: true,
        hostHeader: host,
        visitorKey,
        event: "page_view",
        path,
        country,
        city,
        referrer: nextAttr.referrer,
        utmSource: nextAttr.utmSource,
        utmMedium: nextAttr.utmMedium,
        utmCampaign: nextAttr.utmCampaign,
      });
      if (path === "/checkout") {
        await recordEvent({
          analyticsAllowed: true,
          hostHeader: host,
          visitorKey,
          event: "begin_checkout",
          path,
          country,
          city,
        });
      }
    } catch {
      /* a tracking miss should not block the page */
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|assets/|api/|.*\\..*).*)"],
};
