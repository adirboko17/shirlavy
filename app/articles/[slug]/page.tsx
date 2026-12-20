import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ARTICLES, getArticle } from "@/lib/articles";
import { ArticlePage } from "@/components/article-page";
import { JsonLd } from "@/components/json-ld";
import { articleSchema, breadcrumbSchema, pageMetadata } from "@/lib/seo";
import slotMap from "@/lib/slot-map.json";
import "../../treatments.css";
import "../../service-pages.css";
import "../articles.css";

export function generateStaticParams() {
  return ARTICLES.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) return {};
  return pageMetadata({
    path: `/articles/${article.slug}`,
    title: article.metaTitle,
    description: article.metaDescription,
    image: slotMap[article.heroImage],
    type: "article",
  });
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          ["ראשי", "/"],
          ["מאמרים", "/articles"],
          [`${article.h1} ${article.h1Accent}`, `/articles/${article.slug}`],
        ])}
      />
      <JsonLd
        data={articleSchema({
          headline: `${article.h1} ${article.h1Accent}`,
          description: article.metaDescription,
          path: `/articles/${article.slug}`,
          image: slotMap[article.heroImage],
          datePublished: article.datePublished,
          dateModified: article.dateModified,
          keywords: article.keyword,
        })}
      />
      <ArticlePage article={article} />
    </>
  );
}
