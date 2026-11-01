import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ArticlePage from "../../../features/blog/ArticlePage";
import { findArticle, handbookArticles } from "../../../features/blog/handbookArticles";

type Props = { params: { slug: string } };

export function generateStaticParams() {
   return handbookArticles.map((article) => ({ slug: article.slug }));
}

export function generateMetadata({ params }: Props): Metadata {
   const article = findArticle(params.slug);
   if (!article) return { title: "Không tìm thấy bài viết | JobPilot" };
   return {
      title: `${article.title} | Cẩm nang JobPilot`,
      description: article.summary,
   };
}

export default function Page({ params }: Props) {
   const article = findArticle(params.slug);
   if (!article) notFound();
   return <ArticlePage article={article} />;
}
