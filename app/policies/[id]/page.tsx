import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { policyHtml } from "@/lib/shop-model";
import { loadShop } from "@/lib/storely";
import { LEGAL_UPDATED, legalPolicies } from "@/lib/legal";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbSchema, pageMetadata } from "@/lib/seo";

const POLICY_META: Record<string, { title: string; description: string }> = {
  privacy: { title: "מדיניות פרטיות | שיר לביא", description: "מדיניות הפרטיות של שיר לביא אסתטיקה מתקדמת: איזה מידע נאסף באתר, למה הוא משמש ומהן זכויותייך." },
  terms: { title: "תקנון האתר | שיר לביא", description: "תקנון האתר של שיר לביא אסתטיקה מתקדמת: תנאי רכישה, תשלום, משלוחים, ביטולים והחזרות." },
  shipping: { title: "מדיניות משלוחים | שיר לביא", description: "מדיניות המשלוחים של חנות שיר לביא: שיטות משלוח, זמני אספקה ועלויות המוצגות בקופה לפני התשלום." },
  return: { title: "ביטול עסקה והחזרות | שיר לביא", description: "מדיניות ביטול עסקה והחזרות של שיר לביא אסתטיקה מתקדמת, בהתאם להוראות הדין." },
  accessibility: { title: "הצהרת נגישות | שיר לביא", description: "הצהרת הנגישות של אתר שיר לביא אסתטיקה מתקדמת ודרכי הפנייה בנושאי נגישות." },
  cookies: { title: "מדיניות עוגיות | שיר לביא", description: "מדיניות העוגיות של אתר שיר לביא: עוגיות חיוניות, עוגיות מדידה ואופן שינוי הבחירה בכל עת." },
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const meta = POLICY_META[id];
  if (!meta) return { title: "מדיניות | שיר לביא" };
  return pageMetadata({ path: `/policies/${id}`, title: meta.title, description: meta.description });
}

export default async function PolicyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const shop = await loadShop((await headers()).get("host"));
  const policy = legalPolicies(shop.policies).find((item) => item.id === id);
  if (!policy) notFound();
  return (<>
    <JsonLd data={breadcrumbSchema([["ראשי", "/"], [policy.title, `/policies/${policy.id}`]])} />
    <article style={{ padding: "clamp(120px,14vh,160px) clamp(16px,4vw,48px) 80px" }}>
      <div style={{ maxWidth: 760, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>
        <h1 style={{ margin: 0, fontWeight: 300, fontSize: "clamp(32px,4vw,48px)" }}>{policy.title}</h1>
        <p className="legal-updated">עדכון אחרון: {LEGAL_UPDATED}</p>
        <div className="policy-body" style={{ fontSize: 16, lineHeight: 1.75, color: "#3A3A3A" }} dangerouslySetInnerHTML={{ __html: policyHtml(policy.body) }} />
      </div>
    </article></>
  );
}
