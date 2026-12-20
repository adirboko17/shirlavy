import type { Metadata } from "next";
import { MICROBLADING_PAGE } from "@/lib/service-pages";
import { ServicePage } from "@/components/service-page";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbSchema, pageMetadata, serviceSchema } from "@/lib/seo";
import slotMap from "@/lib/slot-map.json";
import "../treatments.css";
import "../service-pages.css";

const page = MICROBLADING_PAGE;

export const metadata: Metadata = pageMetadata({
  path: `/${page.slug}`,
  title: page.metaTitle,
  description: page.metaDescription,
  image: slotMap[page.heroImage],
});

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([["ראשי", "/"], ["טיפולים", "/aesthetics"], [page.breadcrumbLabel, `/${page.slug}`]])} />
      <JsonLd data={serviceSchema({ name: page.schemaName, serviceType: page.schemaServiceType, description: page.schemaDescription, path: `/${page.slug}` })} />
      <ServicePage page={page} />
    </>
  );
}
