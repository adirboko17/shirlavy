// Server-side Meta Conversions API (CAPI) for store purchases.
//
// Why this exists (root cause, 2026-12-28): until today the ONLY Meta Purchase
// signal was a browser dataLayer push on the /checkout/return page, which runs
// only when the buyer's browser lands back on that exact page after HYP, with
// the payment-confirmation RPC succeeding, in a browser that granted analytics
// consent. The server already knows a payment completed (Storely RPC +
// EZCount receipt) yet nothing told Meta: across all store history the dataset
// recorded zero Purchase events, including a real paid order (#1011, 2026-12-28
// 17:29). This sender fires from the server at the exact points where payment
// completion is confirmed, so a paid order no longer depends on the buyer's
// browser completing a fragile return-page flow.
//
// Guarantees:
// - Fires at most once per order from the server; the browser pushes carry the
//   same event_id (see purchaseEventId), so Meta deduplicates browser+server.
// - Consent-gated exactly like the rest of the site's measurement: it sends
//   only when the buyer granted analytics consent (sl_cookie_consent).
// - Sends NO personal data (no email/phone, hashed or otherwise). Only the
//   order number, value, currency and product ids.
// - Never throws and never blocks the order flow: any failure is swallowed.
// - Inert until META_CAPI_TOKEN is provisioned in the site environment (the
//   token is the same dataset token the CRM uses; it lives only in env).

const PIXEL_ID = process.env.META_PIXEL_ID?.trim() || "1840629697205487";
const GRAPH_VERSION = "v21.0";

export function purchaseEventId(orderNumber: string) {
  return `order_${orderNumber}`;
}

export async function sendMetaPurchase(input: {
  analyticsAllowed?: boolean;
  orderNumber: string;
  value: number;
  currency: string;
  contentIds?: string[];
}): Promise<boolean> {
  if (input.analyticsAllowed !== true) return false;
  const token = process.env.META_CAPI_TOKEN?.trim();
  const number = typeof input.orderNumber === "string" ? input.orderNumber.trim() : "";
  if (!token || !number || !Number.isFinite(input.value)) return false;
  try {
    const response = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${PIXEL_ID}/events`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        data: [
          {
            event_name: "Purchase",
            event_time: Math.floor(Date.now() / 1000),
            event_id: purchaseEventId(number),
            action_source: "website",
            event_source_url: "https://www.shirlavy.co.il/checkout",
            custom_data: {
              value: input.value,
              currency: input.currency || "ILS",
              content_type: "product",
              order_id: number,
              ...(input.contentIds && input.contentIds.length ? { content_ids: input.contentIds } : {}),
            },
          },
        ],
        access_token: token,
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
