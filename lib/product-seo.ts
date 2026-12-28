import type { ShopProduct } from "./shop-model";

export type ProductSeo = { title: string; description: string };

// Hand-written search titles and descriptions for the product pages that
// already rank on Google's first page but earn almost no clicks (Search
// Console, December 2026: the pigments and needles pages collect ~120
// first-page impressions with a single click). Product names, sizes, shades
// and pack contents come from the store data itself; the price is injected
// from the live product record so the text stays truthful if a price
// changes in the store. Everything else keeps the default name-based
// metadata in app/shop/[slug]/page.tsx.
export function productSeo(product: ShopProduct): ProductSeo | null {
  const price = `₪${product.price}`;
  switch (product.handle) {
    case "מחטים-למיקרובליידינג":
      return {
        title: "מחטים למיקרובליידינג מקצועיות, כל הגדלים | SHIR LAVY",
        description: `מחטים למיקרובליידינג בגדלים 16U ו־18U ובתצורות 12CF עד 21CF, אריזה של 10 יחידות ב־${price}. לאמניות איפור קבוע ותלמידות, עם משלוח לכל הארץ.`,
      };
    case "מחטים-למכשור-חשמלי":
      return {
        title: "מחטים למכשור חשמלי לאיפור קבוע 1RL, 3RL, 5RL | SHIR LAVY",
        description: `מחטים למכשיר איפור קבוע חשמלי בגדלים 1RL, 3RL ו־5RL, אריזה של 10 יחידות ב־${price}. דיוק ושליטה לאמניות איפור קבוע, עם משלוח לכל הארץ.`,
      };
    case "קרם-פיגמנט-למיקרובליידינג":
      return {
        title: "פיגמנטים למיקרובליידינג, קרם פיגמנט אורגני | SHIR LAVY",
        description: `קרם פיגמנט אורגני למיקרובליידינג במרקם סמיך לעבודה נקייה ומדויקת, ב־4 גוונים מבראון בהיר עד ג'ט בלאק. ${price}, לאמניות ותלמידות, משלוח לכל הארץ.`,
      };
    case "פיגמנט-נוזלי-לגבות":
      return {
        title: "פיגמנט נוזלי לגבות למכשור חשמלי, 4 גוונים | SHIR LAVY",
        description: `פיגמנט נוזלי אורגני לגבות לעבודה עם מכשור חשמלי, ב־4 גוונים מבראון בהיר עד ג'ט בלאק. ${price}, לאמניות איפור קבוע, עם משלוח לכל הארץ.`,
      };
    case "שבלונות-לעיצוב-גבות":
      return {
        title: "שבלונות לעיצוב גבות מקצועיות | SHIR LAVY",
        description: `שבלונות לעיצוב גבות להדמיית הצורה לפני טיפול ולסימטריה מדויקת בלי ניחושים, מתאימות גם לאיפור יומיומי. ${price}, עם משלוח לכל הארץ.`,
      };
    default:
      return null;
  }
}

// One further-reading link per product category, shown on the product page
// itself so the shop and the guides link to each other in both directions.
export function productReadingLink(product: ShopProduct): { href: string; lead: string; label: string } | null {
  switch (product.catName) {
    case "פיגמנטים":
      return {
        href: "/articles/how-to-choose-microblading-pigment",
        lead: "מתלבטת בין קרם לנוזלי?",
        label: "המדריך של שיר לבחירת פיגמנט",
      };
    case "מחטים":
      return {
        href: "/articles/microblading-course-syllabus-beersheba",
        lead: "לומדת או מתרגלת את התחום?",
        label: "מה לומדים בקורס מיקרובליידינג",
      };
    default:
      return null;
  }
}
