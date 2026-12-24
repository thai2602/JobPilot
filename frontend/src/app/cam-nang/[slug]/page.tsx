import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import ArticlePage from "../../../features/blog/ArticlePage";
import { findArticle, handbookArticles } from "../../../features/blog/handbookArticles";

type Props = { params: { slug: string } };

export function generateStaticParams() {
   return handbookArticles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
   const t = await getTranslations("meta");
   const article = findArticle(params.slug);
   if (!article) return { title: t("articleNotFoundTitle") };
   return {
      title: t("articleTitle", { title: article.title }),
      description: article.summary,
   };
}

export default function Page({ params }: Props) {
   const article = findArticle(params.slug);
   if (!article) notFound();
   return <ArticlePage article={article} />;
}
