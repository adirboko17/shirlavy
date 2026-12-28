import { SITE_URL } from "@/lib/data";
import { loadShop } from "@/lib/storely";
import { productPath } from "@/lib/shop-model";

export const dynamic = "force-dynamic";

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function plain(value: string): string {
  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

// Catalog feeds require absolute image URLs; site-hosted product images
// are stored as root-relative paths.
function absImage(path: string): string {
  return path.startsWith("/") ? `${SITE_URL}${path}` : path;
}

export async function GET() {
  const shop = await loadShop("www.shirlavy.co.il");
  const items = shop.products
    .filter((product) => product.images.length > 0 && product.price > 0)
    .map((product) => {
      const inStock = product.variants.some((variant) => variant.stock == null || variant.stock > 0);
      const price = product.compareAt != null ? product.compareAt : product.price;
      const salePrice = product.compareAt != null ? product.price : null;
      const lines = [
        "    <item>",
        `      <g:id>${esc(product.id)}</g:id>`,
        `      <g:title>${esc(product.name)}</g:title>`,
        `      <g:description>${esc(plain(product.description || product.short).slice(0, 5000))}</g:description>`,
        `      <g:link>${esc(`${SITE_URL}${productPath(product, shop.products)}`)}</g:link>`,
        `      <g:image_link>${esc(absImage(product.images[0]))}</g:image_link>`,
        ...product.images.slice(1, 10).map((image) => `      <g:additional_image_link>${esc(absImage(image))}</g:additional_image_link>`),
        `      <g:availability>${inStock ? "in_stock" : "out_of_stock"}</g:availability>`,
        `      <g:price>${price.toFixed(2)} ILS</g:price>`,
        ...(salePrice != null ? [`      <g:sale_price>${salePrice.toFixed(2)} ILS</g:sale_price>`] : []),
        "      <g:brand>שיר לביא</g:brand>",
        "      <g:condition>new</g:condition>",
        "      <g:identifier_exists>no</g:identifier_exists>",
        ...(product.catName ? [`      <g:product_type>${esc(product.catName)}</g:product_type>`] : []),
        "    </item>",
      ];
      return lines.join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>שיר לביא - אסתטיקה מתקדמת</title>
    <link>${SITE_URL}</link>
    <description>מוצרים מקצועיים לאיפור קבוע לגבות מהקו של שיר לביא</description>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
