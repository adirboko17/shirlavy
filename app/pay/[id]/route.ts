// Payment transition for CRM payment links (HYP), served from the main site.
//
// Why this exists: the business's HYP terminal authorizes only
// www.shirlavy.co.il as the referring domain for its payment pages, so a
// transition page on crm.shirlavy.co.il is rejected by HYP (the Referer is
// the CRM domain). HYP support approved routing the transition through the
// main website instead (support case CRM:0358143, 2026-12-24), with payment
// verification and closing kept on the CRM.
//
// How it works: the CRM creates the payment and stores the signed HYP link;
// its own transition page (crm.shirlavy.co.il/pay/<id>) renders that link.
// This route fetches that page server-side, extracts the signed HYP link and
// the amount, and renders the same interstitial from this domain, so the
// customer's browser navigates to HYP from www.shirlavy.co.il and HYP sees
// Referer: https://www.shirlavy.co.il/ (the site-wide Referrer-Policy is
// strict-origin-when-cross-origin; this route sets it explicitly too).
// A real page with a link + JS hop is used, not a redirect, for the same
// reason as in the CRM: a server redirect would keep the original Referer.
//
// The signed HYP link is never exposed anywhere it was not already exposed:
// it is rendered into the CRM's public transition page today. Card details
// are entered only on HYP's own page; nothing payment-related is stored here.
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const CRM_PAY_BASE = "https://crm.shirlavy.co.il/pay/";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function unescapeHtml(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function page(title: string, body: string, status = 200): NextResponse {
  const html =
    `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width, initial-scale=1">` +
    `<meta name="referrer" content="strict-origin-when-cross-origin">` +
    `<title>${esc(title)}</title><style>` +
    `body{font-family:Heebo,Arial,sans-serif;background:#faf6ef;color:#3d2f23;margin:0;` +
    `display:flex;min-height:100vh;align-items:center;justify-content:center}` +
    `main{background:#fff;border:1px solid #e8dcc8;border-radius:16px;padding:32px 28px;` +
    `max-width:360px;width:calc(100% - 48px);text-align:center;box-shadow:0 8px 30px rgba(61,47,35,.08)}` +
    `h1{font-size:20px;margin:0 0 8px}p{margin:0 0 20px;color:#7a6a58}` +
    `a.btn{display:block;background:#b08d4f;color:#fff;text-decoration:none;font-weight:700;` +
    `padding:14px;border-radius:12px;font-size:17px}</style></head><body><main>${body}</main></body></html>`;
  return new NextResponse(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "referrer-policy": "strict-origin-when-cross-origin",
      "cache-control": "no-store",
    },
  });
}

const NOT_FOUND_BODY =
  "<h1>קישור התשלום לא נמצא</h1><p>אפשר לפנות אלינו בוואטסאפ ונשלח קישור חדש.</p>";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!UUID.test(id)) {
    return page("קישור לא נמצא", NOT_FOUND_BODY, 404);
  }

  let crmHtml = "";
  let crmStatus = 0;
  try {
    const res = await fetch(`${CRM_PAY_BASE}${id}`, {
      cache: "no-store",
      redirect: "follow",
      headers: { "user-agent": "shirlavy-site-pay-transition" },
    });
    crmStatus = res.status;
    crmHtml = await res.text();
  } catch {
    return page(
      "שגיאה זמנית",
      "<h1>משהו השתבש</h1><p>אפשר לנסות שוב בעוד רגע, או לפנות אלינו בוואטסאפ.</p>",
      502,
    );
  }

  // Pending payment: the CRM transition page carries the signed HYP link in
  // its payment button. Mirror the CRM page (same texts) from this domain.
  const hrefMatch = crmHtml.match(/href="(https:\/\/pay\.hyp\.co\.il\/p\/\?[^"]+)"/);
  if (hrefMatch) {
    const href = unescapeHtml(hrefMatch[1]);
    const amountMatch = crmHtml.match(/סכום לתשלום: ₪([^<]+)/);
    const amount = amountMatch ? amountMatch[1].trim() : "";
    return page(
      "תשלום מאובטח",
      `<h1>שיר לביא - אסתטיקה מתקדמת</h1>` +
        `<p>${amount ? `סכום לתשלום: ₪${esc(amount)}<br>` : ""}מעבירים אותך לדף תשלום מאובטח…</p>` +
        `<a class="btn" id="pay" href="${esc(href)}">מעבר לתשלום מאובטח</a>` +
        `<script>setTimeout(function(){location.href=document.getElementById('pay').href;},900);</script>`,
    );
  }
  if (crmHtml.includes("התשלום כבר התקבל")) {
    return page(
      "התשלום התקבל",
      "<h1>התשלום כבר התקבל</h1><p>תודה רבה, נתראה בקליניקה.</p>",
    );
  }
  if (crmStatus === 404 || crmHtml.includes("קישור התשלום לא נמצא")) {
    return page("קישור לא נמצא", NOT_FOUND_BODY, 404);
  }
  return page(
    "קישור לא פעיל",
    "<h1>קישור התשלום אינו פעיל</h1><p>אפשר לפנות אלינו בוואטסאפ ונשלח קישור חדש.</p>",
    410,
  );
}
