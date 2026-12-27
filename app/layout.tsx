import type { Metadata, Viewport } from "next";
import { Heebo } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";
import "./commerce.css";
import "./legal.css";
import "./aria-chat.css";
// Page-specific stylesheets are imported by their own route files
// (home.css, about.css, treatments.css, academy.css, contact.css, checkout.css,
// service-pages.css)
// so every page only downloads the CSS it actually renders.
import { AccessibilityTools, CookiePreferences } from "@/components/legal-controls";
import { Analytics } from "@/components/analytics";
import { SiteProvider } from "@/lib/site";
import { Shell } from "@/components/shell";
import { loadShop } from "@/lib/storely";
import { ShabbatGate } from "@/components/shabbat-gate";
import { AriaChat } from "@/components/aria-chat";
import { shabbatSchedule } from "@/lib/shabbat";
import { shabbatForceClosed } from "@/lib/shabbat-guard";
import { SITE_DESCRIPTION, SITE_EMAIL, SITE_NAME, SITE_URL, PHONE } from "@/lib/data";

const heebo = Heebo({
  subsets: ["hebrew", "latin"],
  weight: ["200", "300", "400", "500", "600"],
  variable: "--font-heebo",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    locale: "he_IL",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  other: {
    "business-profile-verification": "4wP7gG3lgidnsPzXTPO0_1hZibfyNx86eP6-1n8ga4Q",
  },
};

export const viewport: Viewport = {
  themeColor: "#8F6A4B",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const shop = await loadShop((await headers()).get("host"));
  const schedule = shabbatSchedule(new Date());
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: SITE_NAME,
        alternateName: ["שיר לביא", "SHIR LAVY"],
        inLanguage: "he",
        publisher: { "@id": `${SITE_URL}/#business` },
      },
      {
        "@type": ["BeautySalon", "EducationalOrganization", "Organization"],
        "@id": `${SITE_URL}/#business`,
        name: SITE_NAME,
        alternateName: "SHIR LAVY",
        url: `${SITE_URL}/`,
        description: SITE_DESCRIPTION,
        email: SITE_EMAIL,
        telephone: `+${PHONE}`,
        image: `${SITE_URL}/assets/logo-gold.png`,
        logo: `${SITE_URL}/assets/logo-gold.png`,
        inLanguage: "he",
        address: {
          "@type": "PostalAddress",
          addressLocality: "באר שבע",
          addressCountry: "IL",
        },
        areaServed: "באר שבע והדרום",
        sameAs: [
          "https://www.instagram.com/shir_aesthetics/",
          "https://www.facebook.com/lavyshir",
          "https://www.tiktok.com/@shir_lavy",
          "https://www.youtube.com/@shirlavy",
        ],
        openingHoursSpecification: [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"],
            opens: "08:30",
            closes: "18:00",
          },
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Friday"],
            opens: "08:30",
            closes: "12:30",
          },
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Saturday"],
            opens: "00:00",
            closes: "00:00",
          },
        ],
      },
    ],
  };

  return (
    <html lang="he" dir="rtl" className={heebo.variable}>
      <body className={heebo.className}>
        <Analytics />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
        <SiteProvider shop={shop}>
          <ShabbatGate
            initialClosed={schedule.closed || shabbatForceClosed()}
            opensAtIso={schedule.opensAt.toISOString()}
            allowPreview={process.env.VERCEL_ENV !== "production"}
          >
            <Shell>{children}</Shell>
            <AriaChat />
          </ShabbatGate>
        </SiteProvider>
        <AccessibilityTools />
        <CookiePreferences />
      </body>
    </html>
  );
}
