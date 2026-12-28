import { cache } from "react";
import { unstable_cache } from "next/cache";
import { legalPolicies } from "./legal";
import { sendMetaPurchase } from "./meta-capi";
import {
  currencyOf,
  EMPTY_SHOP,
  type Currency,
  type PolicyDoc,
  type PolicyMode,
  type PublicEvent,
  type ShopBundle,
  type ShopCollection,
  type ShippingMethod,
  type ShopOption,
  type ShopProduct,
  type ShopSnapshot,
  type ShopVariant,
} from "@/lib/shop-model";

const ALLOWED_HOSTS = new Set(["shirlavy.vercel.app", "www.shirlavy.co.il"]);
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
const LOCAL_STORE_HOST = "shirlavy.vercel.app";

const FALLBACK_POLICIES: { id: string; title: string }[] = [
  { id: "return", title: "החזרות" },
  { id: "privacy", title: "מדיניות פרטיות" },
  { id: "terms", title: "תקנון" },
  { id: "shipping", title: "משלוחים" },
  { id: "contact", title: "יצירת קשר" },
  { id: "legal", title: "מידע משפטי" },
  { id: "purchase", title: "מדיניות רכישה" },
];

export function requestHostname(hostHeader: string | null) {
  return (hostHeader ?? "").split(",")[0]?.trim().toLowerCase().replace(/:\d+$/, "") ?? "";
}

export function storefrontHostname(hostHeader: string | null) {
  const host = requestHostname(hostHeader);
  if (ALLOWED_HOSTS.has(host)) return host;
  if (LOCAL_HOSTS.has(host)) return LOCAL_STORE_HOST;
  return "";
}

function storelyEnv() {
  const url = (process.env.STORELY_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL)?.trim().replace(/\/$/, "");
  const key = (process.env.STORELY_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)?.trim();
  const trackingKey = process.env.STORELY_TRACKING_KEY?.trim();
  if (!url || !key || !trackingKey) return null;
  return { url, key, trackingKey };
}

function recordOf(value: unknown): Record<string, unknown> | null {
  if (typeof value === "string") {
    try {
      return recordOf(JSON.parse(value));
    } catch {
      return null;
    }
  }
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function text(value: unknown, max = 4000) {
  return typeof value === "string" ? value.replace(/\u0000/g, "").trim().slice(0, max) : "";
}

function amount(value: unknown) {
  const number = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(number) ? Math.round(number * 100) / 100 : null;
}

function httpsOrPath(value: unknown) {
  const raw = text(value, 2000);
  if (raw.startsWith("https://")) return raw;
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return "";
}

async function rpc(name: string, body: Record<string, unknown>, timeoutMs = 8000) {
  const env = storelyEnv();
  if (!env) return null;
  try {
    const response = await fetch(`${env.url}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: {
        apikey: env.key,
        authorization: `Bearer ${env.key}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) return null;
    return payload;
  } catch {
    return null;
  }
}

function modeOf(value: unknown): PolicyMode {
  return value === "link" || value === "checkbox" || value === "hidden" ? value : "hidden";
}

function policiesOf(value: unknown): PolicyDoc[] {
  const record = recordOf(value);
  if (!record) return [];
  if (Array.isArray(record.items)) {
    const docs: PolicyDoc[] = [];
    for (const item of record.items) {
      const row = recordOf(item);
      const id = text(row?.id, 80);
      const title = text(row?.title, 160);
      if (!id || !title) continue;
      docs.push({
        id,
        title,
        body: text(row?.body, 200000),
        footer: row?.footer === true,
        cart: modeOf(row?.cart),
        checkout: modeOf(row?.checkout),
      });
    }
    return docs;
  }
  const docs: PolicyDoc[] = [];
  for (const item of FALLBACK_POLICIES) {
    const body = text(record[item.id], 200000);
    if (!body) continue;
    docs.push({ id: item.id, title: item.title, body, footer: true, cart: "link", checkout: "link" });
  }
  return docs;
}

function bundlesOf(value: unknown): ShopBundle[] {
  if (!Array.isArray(value)) return [];
  const bundles: ShopBundle[] = [];
  for (const item of value) {
    const row = recordOf(item);
    const qty = Number(row?.qty);
    const price = amount(row?.price);
    if (!Number.isInteger(qty) || qty < 2 || qty > 99 || price == null || price < 0) continue;
    const image = httpsOrPath(row?.image);
    const tag = text(row?.tag, 24);
    bundles.push({
      qty,
      price,
      label: text(row?.label, 80) || `מארז ${qty}`,
      ...(image ? { image } : {}),
      ...(tag ? { tag } : {}),
    });
  }
  return bundles.sort((a, b) => a.qty - b.qty);
}

function optionsOf(value: unknown): ShopOption[] {
  if (!Array.isArray(value)) return [];
  const options: ShopOption[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    const row = recordOf(item);
    const name = text(row?.name, 40);
    if (!name || seen.has(name) || !Array.isArray(row?.values)) continue;
    const values: string[] = [];
    const used = new Set<string>();
    for (const entry of row.values) {
      const label = text(entry, 40);
      if (!label || label.includes("/") || used.has(label)) continue;
      used.add(label);
      values.push(label);
      if (values.length === 30) break;
    }
    if (!values.length) continue;
    seen.add(name);
    const colors: Record<string, string> = {};
    const rawColors = recordOf(row?.colors);
    for (const label of values) {
      const hex = text(rawColors?.[label], 7).toLowerCase();
      if (/^#[0-9a-f]{6}$/.test(hex)) colors[label] = hex;
    }
    options.push({ name, values, ...(Object.keys(colors).length ? { colors } : {}) });
    if (options.length === 3) break;
  }
  return options;
}

function selectedOf(row: Record<string, unknown> | null, title: string, options: ShopOption[]) {
  const selected: Record<string, string> = {};
  const picked = recordOf(row?.selected);
  for (const option of options) {
    const choice = text(picked?.[option.name], 40);
    if (choice) selected[option.name] = choice;
  }
  if (Object.keys(selected).length || !options.length || !title) return selected;
  const parts = title.split(" / ");
  options.forEach((option, index) => {
    const choice = text(parts[index], 40);
    if (choice) selected[option.name] = choice;
  });
  return selected;
}

function variantsOf(value: unknown, fallbackPrice: number, options: ShopOption[]): ShopVariant[] {
  if (!Array.isArray(value)) return [];
  const variants: ShopVariant[] = [];
  for (const item of value) {
    const row = recordOf(item);
    const id = text(row?.id, 80);
    const price = amount(row?.price) ?? fallbackPrice;
    if (!id || price < 0) continue;
    const stockValue = row?.stock ?? row?.available ?? row?.quantity ?? row?.inventory_quantity;
    const stockNumber =
      typeof stockValue === "number"
        ? stockValue
        : typeof stockValue === "string"
          ? Number(stockValue)
          : stockValue === false
            ? 0
            : NaN;
    const tracked = row?.tracked !== false;
    const title = text(row?.title, 120);
    const image = httpsOrPath(row?.image);
    variants.push({
      id,
      title,
      sku: text(row?.sku, 80),
      price,
      // Availability follows the Storely tracking flag, not the raw
      // quantity field. A variant Storely does not inventory-track
      // (`tracked: false`) is orderable (stock: null): the quantity field
      // on such variants is a meaningless default (0) that does NOT
      // reflect physical stock. Treating it as real stock (PR #68,
      // 2026-12-28) wrongly marked in-stock products as sold out across
      // the shop; Shir Lavy, the business owner and the authority on
      // physical stock, confirmed the same day that everything is in
      // stock except the one variant listed in
      // MANUAL_OUT_OF_STOCK_VARIANTS below. A tracked variant is counted
      // by its quantity (which may arrive under stock / available /
      // quantity / inventory_quantity, or as a boolean available flag,
      // false = 0); a tracked variant with no quantity fails closed at 0.
      stock: !tracked ? null : Number.isFinite(stockNumber) ? stockNumber : 0,
      selected: selectedOf(row, title, options),
      ...(image.startsWith("https://") ? { image } : {}),
    });
  }
  return variants;
}

// Approved branded product images (Noam Lavy, 2026-12-28), hosted by the
// site under /product-images/. They replace the Storely media set for these
// products everywhere the shop data is consumed: product pages, cards and
// the /feed/products.xml catalog feed (Meta, Google Merchant Center,
// WhatsApp). The Storely media itself still holds the old photos because
// the Storely API token returns 401 (INC-2026-007); once the media is
// replaced inside Storely, delete this override and the files together.
const PRODUCT_IMAGE_OVERRIDES: Record<string, string[]> = {
  "f98de626-0c3c-43f1-98f8-87c3774ade2a": ["/product-images/f98de626-0c3c-43f1-98f8-87c3774ade2a.webp"],
  "014e411e-8517-483f-bccd-282a13f1e974": ["/product-images/014e411e-8517-483f-bccd-282a13f1e974.webp"],
  "5e54571c-1a51-4df4-bfdd-47ed509e7044": [
    "/product-images/5e54571c-1a51-4df4-bfdd-47ed509e7044.webp",
    "/product-images/5e54571c-1a51-4df4-bfdd-47ed509e7044-ctx.webp",
  ],
  "7b9e7315-d604-4c36-9954-cd08cb8a07c1": [
    "/product-images/7b9e7315-d604-4c36-9954-cd08cb8a07c1.webp",
    "/product-images/7b9e7315-d604-4c36-9954-cd08cb8a07c1-ctx.webp",
  ],
  "a8750947-07b2-4e2e-9f61-d1e3c02d833d": [
    "/product-images/a8750947-07b2-4e2e-9f61-d1e3c02d833d.webp",
    "/product-images/a8750947-07b2-4e2e-9f61-d1e3c02d833d-ctx.webp",
  ],
  "84d83b23-5c63-4b34-bf7b-93d5feac1297": ["/product-images/84d83b23-5c63-4b34-bf7b-93d5feac1297.webp"],
  "c16ff077-a836-47aa-be8e-2ca8f3bb4ade": ["/product-images/c16ff077-a836-47aa-be8e-2ca8f3bb4ade.webp"],
  "eeec8866-4a3c-46e3-8655-72d759b5143a": ["/product-images/eeec8866-4a3c-46e3-8655-72d759b5143a.webp"],
  "826dfaf1-f3ed-4229-bb8a-67b0cc502293": [
    "/product-images/826dfaf1-f3ed-4229-bb8a-67b0cc502293.webp",
    "/product-images/826dfaf1-f3ed-4229-bb8a-67b0cc502293-ctx.webp",
  ],
  "13b47da2-68f7-4250-a76c-1e3319ea42e6": ["/product-images/13b47da2-68f7-4250-a76c-1e3319ea42e6.webp"],
  "7adc90cb-85ba-4349-b9cd-37497fe364ee": ["/product-images/7adc90cb-85ba-4349-b9cd-37497fe364ee.webp"],
  "9427e8e6-708e-4bed-bc15-e86e9ddbf4e3": ["/product-images/9427e8e6-708e-4bed-bc15-e86e9ddbf4e3.webp"],
  "d797811c-5919-414b-aa6c-4e22b2ca64fc": ["/product-images/d797811c-5919-414b-aa6c-4e22b2ca64fc.webp"],
  "ad5b2193-b01f-4379-b2ef-eed44868bafe": ["/product-images/ad5b2193-b01f-4379-b2ef-eed44868bafe.webp"],
};

// Manual variant-level out-of-stock overrides, set by Shir Lavy, the
// business owner and the authority on physical stock (relayed via Noam
// Lavy, 2026-12-28). The variants listed here are not inventory-tracked
// in Storely, so their real availability cannot come from Storely data:
// the owner confirmed everything in the shop is in stock EXCEPT the
// variant below. Key: product id. Value: variant ids forced to stock 0
// (blocked on the product page, in the catalog feed logic and by the
// server-side stock gate). Remove an entry as soon as the variant is
// physically back in stock.
// - מחטים למכשור חשמלי (electric machine needles): variant 3RL
//   (19a3d40d-6f88-41d0-9d01-02687caef635), "מחט מספר 3", is truly sold out.
const MANUAL_OUT_OF_STOCK_VARIANTS: Record<string, string[]> = {
  "f98de626-0c3c-43f1-98f8-87c3774ade2a": ["19a3d40d-6f88-41d0-9d01-02687caef635"],
};

function productsOf(value: unknown, collections: ShopCollection[]): ShopProduct[] {
  if (!Array.isArray(value)) return [];
  const products: ShopProduct[] = [];
  value.forEach((item, index) => {
    const row = recordOf(item);
    const id = text(row?.id, 80);
    const name = text(row?.title, 200);
    if (!id || !name) return;
    const price = amount(row?.price) ?? 0;
    const compare = amount(row?.compareAt);
    const merch = recordOf(row?.merch);
    const options = optionsOf(row?.options ?? merch?.options);
    const parsedVariants = variantsOf(row?.variants, price, options);
    const forcedOut = MANUAL_OUT_OF_STOCK_VARIANTS[id];
    const variants = forcedOut
      ? parsedVariants.map((variant) => (forcedOut.includes(variant.id) ? { ...variant, stock: 0 } : variant))
      : parsedVariants;
    const badge = recordOf(merch?.badge);
    const badgeLabel = badge?.hidden === true ? "" : text(badge?.label, 24);
    const tags = Array.isArray(row?.tags) ? row.tags.filter((tag): tag is string => typeof tag === "string") : [];
    const description = text(row?.description, 8000);
    const collection = collections.find((entry) => entry.productIds.includes(id));
    const images = PRODUCT_IMAGE_OVERRIDES[id] ?? (Array.isArray(row?.media)
      ? row.media.flatMap((media) => {
          const path = httpsOrPath(recordOf(media)?.path ?? media);
          return path ? [path] : [];
        })
      : []);
    const haystack = `${tags.join(" ")} ${badgeLabel}`;
    products.push({
      id,
      name,
      handle: text(row?.handle, 160),
      short: description.replace(/\s+/g, " ").slice(0, 180),
      description,
      cat: collection?.id || text(row?.category, 80),
      catName: collection?.title || text(row?.category, 80),
      ...(badgeLabel ? { tag: badgeLabel } : {}),
      isNew: /חדש|\bnew\b/i.test(haystack),
      best: /נמכר|מומלץ|\bbest\b/i.test(haystack),
      rank: index,
      price: variants.length ? Math.min(...variants.map((variant) => variant.price)) : price,
      compareAt: compare != null && compare > (variants.length ? Math.min(...variants.map((variant) => variant.price)) : price) ? compare : null,
      images,
      options,
      variants: variants.length ? variants : [{ id, title: "", sku: "", price, stock: null, selected: {} }],
      bundles: bundlesOf(merch?.bundles),
    });
  });
  return products;
}

function collectionsOf(value: unknown): ShopCollection[] {
  if (!Array.isArray(value)) return [];
  const collections: ShopCollection[] = [];
  for (const item of value) {
    const row = recordOf(item);
    const id = text(row?.id, 80);
    const title = text(row?.title, 160);
    if (!id || !title) continue;
    const productIds = Array.isArray(row?.productIds)
      ? row.productIds.filter((entry): entry is string => typeof entry === "string" && entry.length > 0)
      : [];
    collections.push({ id, title, handle: text(row?.handle, 160), productIds });
  }
  return collections;
}

function shippingOf(value: unknown): ShippingMethod[] {
  if (!Array.isArray(value)) return [];
  const methods: ShippingMethod[] = [];
  for (const item of value) {
    const row = recordOf(item);
    const name = text(row?.name, 160);
    const price = amount(row?.price);
    if (!name || price == null || price < 0) continue;
    methods.push({ name, price, zone: text(row?.zone, 160) });
  }
  return methods;
}

function eventsOf(value: unknown): PublicEvent[] {
  if (!Array.isArray(value)) return [];
  const events: PublicEvent[] = [];
  for (const item of value) {
    const row = recordOf(item);
    const slug = text(row?.slug, 160);
    const title = text(row?.title, 200);
    const status = row?.status;
    if (!slug || !title) continue;
    if (status !== "open" && status !== "full" && status !== "ended" && status !== "cancelled") continue;
    const image = text(row?.image, 2000);
    events.push({
      slug,
      title,
      short: text(row?.short, 500),
      body: Array.isArray(row?.body) ? row.body.filter((part): part is string => typeof part === "string") : [],
      date: text(row?.date, 10),
      from: text(row?.from, 5),
      to: text(row?.to, 5),
      online: row?.online === true,
      address: row?.online === true ? null : text(row?.address, 300) || null,
      price: amount(row?.price) ?? 0,
      status,
      image: image.startsWith("https://") ? image : null,
    });
  }
  return events;
}

async function loadEvents() {
  const storeId = process.env.STORELY_STORE_ID?.trim();
  if (!storeId) return [];
  const payload = await rpc("store_public_events", { target_store: storeId });
  return eventsOf(payload);
}

async function fetchShopSnapshot(hostname: string): Promise<ShopSnapshot> {
  const env = storelyEnv();
  if (!env) return EMPTY_SHOP;
  const [payload, events] = await Promise.all([
    rpc("storefront_shop", { tracking_key: env.trackingKey, hostname }),
    loadEvents(),
  ]);
  const record = recordOf(payload);
  if (!record || record.ok !== true) return { ...EMPTY_SHOP, events };
  const collections = collectionsOf(record.collections);
  return {
    currency: currencyOf(record.currency),
    products: productsOf(record.products, collections),
    collections,
    shipping: shippingOf(record.shipping),
    policies: legalPolicies(policiesOf(record.policies)),
    popups: Array.isArray(record.popups) ? record.popups.slice(0, 20) : [],
    quiz: record.quiz && typeof record.quiz === "object" ? record.quiz : null,
    events,
  };
}

const cachedShopSnapshot = unstable_cache(
  async (hostname: string) => fetchShopSnapshot(hostname),
  ["storely-shop-snapshot"],
  { revalidate: 300, tags: ["storely-shop"] },
);

export const loadShop = cache(async (hostHeader: string | null): Promise<ShopSnapshot> => {
  const hostname = storefrontHostname(hostHeader);
  if (!hostname) return EMPTY_SHOP;
  return cachedShopSnapshot(hostname);
});

// Server-side stock gate for quote/order lines. Returns a customer-facing
// reason when a line asks for more units of a variant than Storely has in
// stock (a quantity of 0 blocks the line entirely), or null when every line
// is orderable. Variants with stock: null are untracked in Storely and stay
// orderable; variants missing from the snapshot are left to the Storely RPCs.
export function stockBlockReason(shop: ShopSnapshot, lines: StoreLine[]): string | null {
  const wanted = new Map<string, number>();
  for (const line of lines) {
    wanted.set(line.variantId, (wanted.get(line.variantId) ?? 0) + line.quantity);
  }
  for (const [variantId, quantity] of wanted) {
    for (const product of shop.products) {
      const variant = product.variants.find((item) => item.id === variantId);
      if (!variant) continue;
      if (variant.stock != null && quantity > variant.stock) {
        return variant.stock === 0
          ? `המוצר "${product.name}" אזל מהמלאי ולא ניתן להזמין אותו כרגע`
          : `המוצר "${product.name}" זמין בכמות של ${variant.stock} יחידות בלבד`;
      }
      break;
    }
  }
  return null;
}

export type StoreLine = { variantId: string; quantity: number; bundle?: boolean; bundleQty?: number };

export type QuoteResult =
  | {
      ok: true;
      total: number;
      currency: Currency;
      shipping: number | null;
      discount: number;
      discountCode: string;
      addGift: boolean;
      giftVariantId: string;
      giftQuantity: number;
      giftTitle: string;
      bundleBlocked: boolean;
    }
  | { ok: false; reason: string };

export async function quoteShop(input: {
  hostHeader: string | null;
  lines: StoreLine[];
  code: string;
  shippingName: string;
  email: string;
  giftCode: string;
}): Promise<QuoteResult> {
  const hostname = storefrontHostname(input.hostHeader);
  const env = storelyEnv();
  if (!hostname || !env) return { ok: false, reason: "לא הצלחנו לחשב את הסכום לתשלום" };
  const payload = await rpc("quote_storefront", {
    tracking_key: env.trackingKey,
    hostname,
    lines: input.lines,
    code: input.code,
    shipping_name: input.shippingName,
    customer_email: input.email,
    gift_code: input.giftCode,
  });
  const record = recordOf(payload);
  const total = amount(record?.total);
  if (!record || record.ok !== true || total == null || total < 0) {
    return { ok: false, reason: text(record?.reason, 300) || text(record?.message, 300) || "לא הצלחנו לחשב את הסכום לתשלום" };
  }
  const giftQuantity = Number(record.giftQuantity);
  return {
    ok: true,
    total,
    currency: currencyOf(record.currency),
    shipping: amount(record.shipping),
    discount: amount(record.discount) ?? 0,
    discountCode: text(record.discountCode, 80),
    addGift: record.addGift === true,
    giftVariantId: text(record.giftVariantId, 80),
    giftQuantity: Number.isInteger(giftQuantity) && giftQuantity > 0 ? giftQuantity : 1,
    giftTitle: text(record.giftTitle, 200),
    bundleBlocked: record.bundleBlocked === true,
  };
}

export async function saveCheckout(input: {
  hostHeader: string | null;
  visitorKey: string;
  lines: StoreLine[];
  customer: { name?: string; email?: string; phone?: string; street?: string; city?: string; zip?: string };
  shippingName: string;
}) {
  const hostname = storefrontHostname(input.hostHeader);
  const env = storelyEnv();
  if (!hostname || !env || !input.lines.length) return;
  const customer = input.customer;
  await rpc("save_storefront_checkout", {
    tracking_key: env.trackingKey,
    hostname,
    visitor_key: input.visitorKey,
    lines: input.lines,
    customer_name: customer.name ?? "",
    customer_email: customer.email ?? "",
    customer_phone: customer.phone ?? "",
    customer_street: customer.street ?? "",
    customer_city: customer.city ?? "",
    customer_zip: customer.zip ?? "",
    shipping_name: input.shippingName,
  });
}

export async function placeOrder(input: {
  hostHeader: string | null;
  visitorKey: string;
  lines: StoreLine[];
  customer: { name: string; email: string; phone: string; street: string; city: string; zip: string };
  shippingName: string;
  code: string;
  giftCode: string;
}) {
  const hostname = storefrontHostname(input.hostHeader);
  const env = storelyEnv();
  if (!hostname || !env) return { ok: false as const, reason: "לא הצלחנו לשמור את ההזמנה" };
  const payload = await rpc("place_storefront_order", {
    tracking_key: env.trackingKey,
    hostname,
    visitor_key: input.visitorKey,
    lines: input.lines,
    customer_name: input.customer.name,
    customer_email: input.customer.email,
    customer_phone: input.customer.phone,
    customer_street: input.customer.street,
    customer_city: input.customer.city,
    customer_zip: input.customer.zip,
    shipping_name: input.shippingName,
    code: input.code,
    gift_code: input.giftCode,
    payment_status: "paid",
  });
  const record = recordOf(payload);
  const orderNumber = record?.orderNumber;
  const number = typeof orderNumber === "string" || typeof orderNumber === "number" ? String(orderNumber).trim() : "";
  if (!record || record.ok !== true || !number) {
    return { ok: false as const, reason: text(record?.reason, 300) || "לא הצלחנו לשמור את ההזמנה" };
  }
  const total = amount(record.total) ?? 0;
  await recordEvent({
    hostHeader: input.hostHeader,
    visitorKey: input.visitorKey,
    event: "purchase",
    path: "/checkout",
    amount: total,
  });
  return { ok: true as const, orderNumber: number, total, currency: currencyOf(record.currency) };
}

export async function beginPayment(input: {
  analyticsAllowed?: boolean;
  hostHeader: string | null;
  visitorKey: string;
  lines: StoreLine[];
  customer: { name: string; email: string; phone: string; street: string; city: string; zip: string };
  shippingName: string;
  code: string;
  giftCode: string;
}) {
  const hostname = storefrontHostname(input.hostHeader);
  const env = storelyEnv();
  if (!hostname || !env) return { ok: false as const, reason: "לא הצלחנו לפתוח תשלום" };
  const payload = await rpc("begin_storefront_payment", {
    tracking_key: env.trackingKey,
    hostname,
    visitor_key: input.visitorKey,
    lines: input.lines,
    customer_name: input.customer.name,
    customer_email: input.customer.email,
    customer_phone: input.customer.phone,
    customer_street: input.customer.street,
    customer_city: input.customer.city,
    customer_zip: input.customer.zip,
    shipping_name: input.shippingName,
    code: input.code,
    gift_code: input.giftCode,
  }, 20000);
  const record = recordOf(payload);
  const url = text(record?.url, 4000);
  if (record?.ok === true && url.startsWith("https://pay.hyp.co.il/p/?")) {
    return { ok: true as const, url };
  }
  const orderNumber = record?.orderNumber;
  const number = typeof orderNumber === "string" || typeof orderNumber === "number" ? String(orderNumber).trim() : "";
  if (record?.ok === true && number) {
    await recordEvent({
      analyticsAllowed: input.analyticsAllowed,
      hostHeader: input.hostHeader,
      visitorKey: input.visitorKey,
      event: "purchase",
      path: "/checkout",
      amount: amount(record.total) ?? 0,
    });
    // Payment completed without a HYP redirect (e.g. zero-total order): the
    // server confirms it here, so Meta is told here too, not only via the
    // buyer's browser. Same event_id as the checkout page push (dedupe).
    void sendMetaPurchase({
      analyticsAllowed: input.analyticsAllowed,
      orderNumber: number,
      value: amount(record.total) ?? 0,
      currency: currencyOf(record.currency),
    });
    return { ok: true as const, orderNumber: number, total: amount(record.total) ?? 0, currency: currencyOf(record.currency) };
  }
  return { ok: false as const, reason: text(record?.reason, 300) || "לא הצלחנו לפתוח את דף התשלום" };
}

export async function recoverCheckout(input: { hostHeader: string | null; checkoutId: string }) {
  const hostname = storefrontHostname(input.hostHeader);
  const env = storelyEnv();
  if (!hostname || !env) return { ok: false as const, reason: "העגלה לא נמצאה" };
  const payload = await rpc("recover_storefront_checkout", {
    tracking_key: env.trackingKey,
    hostname,
    checkout_id: input.checkoutId,
  });
  const record = recordOf(payload);
  if (!record || record.ok !== true || !Array.isArray(record.lines)) {
    return { ok: false as const, reason: "העגלה לא נמצאה" };
  }
  const lines = record.lines.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const id = text(row.id, 80);
    const quantity = Number(row.qty);
    const price = amount(row.price);
    if (!id || !Number.isInteger(quantity) || quantity < 1 || quantity > 99 || price == null) return [];
    return [{
      id,
      name: text(row.name, 160),
      detail: text(row.sub, 160),
      image: text(row.image, 500),
      price,
      quantity,
    }];
  });
  if (!lines.length) return { ok: false as const, reason: "העגלה לא נמצאה" };
  return {
    ok: true as const,
    name: text(record.name, 120),
    email: text(record.email, 180),
    phone: text(record.phone, 40),
    street: text(record.street, 180),
    city: text(record.city, 80),
    zip: text(record.zip, 20),
    lines,
  };
}

export async function completePayment(input: { hostHeader: string | null; query: string; analyticsAllowed?: boolean }) {
  const hostname = storefrontHostname(input.hostHeader);
  const env = storelyEnv();
  if (!hostname || !env) return { ok: false as const, reason: "לא הצלחנו לאשר את התשלום" };
  const payload = await rpc("complete_storefront_payment", {
    tracking_key: env.trackingKey,
    hostname,
    query: input.query,
  }, 20000);
  const record = recordOf(payload);
  const orderNumber = record?.orderNumber;
  const number = typeof orderNumber === "string" || typeof orderNumber === "number" ? String(orderNumber).trim() : "";
  if (!record || record.ok !== true || !number) {
    return { ok: false as const, reason: text(record?.reason, 300) || "לא הצלחנו לאשר את התשלום" };
  }
  const receipt = recordOf(record.receipt);
  const lines = Array.isArray(receipt?.lines)
    ? receipt.lines.flatMap((item) => {
        const row = recordOf(item);
        const title = text(row?.title, 160);
        const quantity = Number(row?.quantity);
        const unitPrice = amount(row?.unitPrice);
        const productId = text(row?.productId, 80) || text(row?.product_id, 80);
        if (!title || !Number.isInteger(quantity) || quantity < 1 || unitPrice == null) return [];
        return [{ title, quantity, unitPrice, ...(productId ? { productId } : {}) }];
      })
    : [];
  const total = amount(receipt?.total) ?? amount(record.total) ?? 0;
  const visitorKey = text(record.visitorKey, 80);
  if (visitorKey) {
    await recordEvent({
      analyticsAllowed: input.analyticsAllowed,
      hostHeader: input.hostHeader,
      visitorKey,
      event: "purchase",
      path: "/checkout",
      amount: amount(record.total) ?? 0,
    });
  }
  // The payment is confirmed by the server at this point (Storely RPC ok +
  // order number). Tell Meta from the server as well: the browser push on
  // /checkout/return alone proved unreliable (zero Purchase events in the
  // dataset's history). Same event_id as the browser push, so Meta dedupes.
  void sendMetaPurchase({
    analyticsAllowed: input.analyticsAllowed,
    orderNumber: number,
    value: total,
    currency: currencyOf(record.currency),
    contentIds: Array.from(new Set(lines.map((line) => line.productId || "").filter(Boolean))),
  });
  return {
    ok: true as const,
    orderNumber: number,
    total,
    currency: currencyOf(record.currency),
    discount: amount(receipt?.discount) ?? 0,
    shipping: amount(receipt?.shipping) ?? 0,
    shippingName: text(receipt?.shippingName, 120),
    email: text(receipt?.email, 180),
    lines,
  };
}

export async function recordEvent(input: {
  analyticsAllowed?: boolean;
  hostHeader: string | null;
  visitorKey: string;
  event: "page_view" | "add_to_cart" | "begin_checkout" | "purchase";
  path: string;
  country?: string;
  city?: string;
  amount?: number;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}) {
  if (input.analyticsAllowed !== true) return false;
  const hostname = storefrontHostname(input.hostHeader);
  const env = storelyEnv();
  if (!hostname || !env) return false;
  const body: Record<string, string | number> = {
    tracking_key: env.trackingKey,
    hostname,
    visitor_key: input.visitorKey,
    event_name: input.event,
    path: input.path.split("?")[0]?.split("#")[0] || "/",
    country: input.country ?? "",
    city: input.city ?? "",
    referrer: input.referrer ?? "",
    utm_source: input.utmSource ?? "",
    utm_medium: input.utmMedium ?? "",
    utm_campaign: input.utmCampaign ?? "",
  };
  if (input.event === "purchase" && Number.isFinite(input.amount)) body.amount = input.amount as number;
  const payload = await rpc("record_storefront_event", body);
  return recordOf(payload)?.ok === true;
}

export async function submitPopupLead(input: {
  hostHeader: string | null;
  popupId: string;
  fields: Record<string, string>;
  pagePath: string;
}) {
  const hostname = storefrontHostname(input.hostHeader);
  const env = storelyEnv();
  if (!hostname || !env) return { ok: false as const, reason: "לא הצלחנו לשמור את הפרטים" };
  const payload = await rpc("submit_store_popup_lead", {
    tracking_key: env.trackingKey,
    hostname,
    popup_id: input.popupId,
    fields: input.fields,
    page_path: input.pagePath,
  });
  const record = recordOf(payload);
  if (!record || record.ok !== true) return { ok: false as const, reason: text(record?.reason, 300) || "לא הצלחנו לשמור את הפרטים" };
  return { ok: true as const };
}

function storeId() {
  return process.env.STORELY_STORE_ID?.trim() || "";
}

export async function registerEvent(input: {
  eventSlug: string;
  fullName: string;
  phone: string;
  email: string;
  stage: "pregnant" | "gave_birth";
  dueDate: string | null;
  pregnancyWeek: number | null;
  babyBirthDate: string | null;
  termsAccepted: boolean;
  marketingConsent: boolean;
}) {
  const target = storeId();
  if (!target) return { ok: false as const, reason: "האירוע לא זמין" };
  const payload = await rpc("register_store_event", {
    target_store: target,
    event_slug: input.eventSlug,
    full_name: input.fullName,
    phone: input.phone,
    email: input.email,
    stage: input.stage,
    due_date: input.dueDate,
    pregnancy_week: input.pregnancyWeek,
    baby_birth_date: input.babyBirthDate,
    terms_accepted: input.termsAccepted,
    marketing_consent: input.marketingConsent,
  });
  const record = recordOf(payload);
  if (!record || record.ok !== true) return { ok: false as const, reason: text(record?.reason, 300) || "ההרשמה לא נשמרה" };
  return {
    ok: true as const,
    pending: record.pending === true,
    registrationId: text(record.registrationId, 80),
    price: amount(record.price) ?? 0,
  };
}

export async function confirmEventPayment(registrationId: string) {
  const target = storeId();
  if (!target) return { ok: false as const, reason: "האירוע לא זמין" };
  const payload = await rpc("confirm_store_event_payment", {
    target_store: target,
    registration_id: registrationId,
  });
  const record = recordOf(payload);
  const orderNumber = record?.orderNumber;
  const number = typeof orderNumber === "string" || typeof orderNumber === "number" ? String(orderNumber).trim() : "";
  if (!record || record.ok !== true) return { ok: false as const, reason: text(record?.reason, 300) || "התשלום לא נרשם" };
  return { ok: true as const, orderNumber: number };
}
