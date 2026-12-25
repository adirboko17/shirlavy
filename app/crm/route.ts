// Internal TEST route: the CRM payment transition (HYP) served from a PATH
// on the main site (www.shirlavy.co.il/crm?pay=<payment_id>) instead of the
// /pay/<id> path, to test whether the URL shape (path vs. subdomain) has any
// effect on HYP's rejection of the signed payment links.
//
// With ?pay=<payment_id> this behaves exactly like app/pay/[id]/route.ts:
// it fetches the CRM transition page (crm.shirlavy.co.il/pay/<id>)
// server-side, extracts the signed HYP link and the amount, and renders the
// same interstitial from this domain. Without the parameter it renders a
// minimal internal index of the existing test payments.
//
// This is a test page only: every response carries X-Robots-Tag: noindex
// (and the index page a robots meta) so it is not indexed. The existing
// /pay route and the crm.shirlavy.co.il subdomain are untouched.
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
    `<meta name="robots" content="noindex">` +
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
      "x-robots-tag": "noindex",
    },
  });
}

const NOT_FOUND_BODY =
  "<h1>קישור התשלום לא נמצא</h1><p>אפשר לפנות אלינו בוואטסאפ ונשלח קישור חדש.</p>";

// Mirrors app/pay/[id]/route.ts exactly for a given payment id.
async function renderPayment(id: string): Promise<NextResponse> {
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

const TEST_PAYMENTS: Array<{ id: string; label: string }> = [
  {
    id: "986881d5-4856-4672-9450-73d540c8f177",
    label: "בדיקה מקורית, עברית, 5 ש״ח",
  },
  {
    id: "0f1d9866-fab7-454d-a91e-b51d67504982",
    label: "בדיקת ASCII, אנגלית בלבד, 5 ש״ח",
  },
];

function renderIndex(): NextResponse {
  const items = TEST_PAYMENTS.map(
    (t) =>
      `<a class="btn" style="margin-bottom:12px" href="/crm?pay=${t.id}">${esc(t.label)}</a>`,
  ).join("");
  return page(
    "בדיקות תשלום (פנימי)",
    `<h1>בדיקות תשלום HYP</h1>` +
      `<p>דף בדיקה פנימי: מעבר תשלום מנתיב באתר הראשי.</p>` +
      items,
  );
}

export async function GET(request: NextRequest) {
  const payId = request.nextUrl.searchParams.get("pay");
  if (payId) {
    return renderPayment(payId);
  }
  return renderIndex();
}
