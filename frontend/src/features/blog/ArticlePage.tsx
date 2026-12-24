import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowLeft, ArrowRight, CheckCircle2, Lightbulb, XCircle } from "lucide-react";
import {
   relatedArticles,
   type ArticleBlock,
   type HandbookArticle,
} from "./handbookArticles";
import { CategoryLabel, ReadingTime, handbookPanelClass } from "./HandbookLabels";

export default function ArticlePage({ article }: { article: HandbookArticle }) {
   const related = relatedArticles(article);
   const t = useTranslations("handbook");

   return (
      <article className={handbookPanelClass}>
         <nav aria-label={t("breadcrumb")} className="text-sm">
            <Link href="/cam-nang" className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-emerald-800">
               <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {t("title")}
            </Link>
         </nav>

         <header className="mt-8 border-b border-slate-200 pb-8">
            <div className="flex flex-wrap items-center gap-4">
               <CategoryLabel category={article.category} className="!self-center" />
               <ReadingTime article={article} />
            </div>
            <h1 lang="vi" className="mt-4 max-w-3xl text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl">{article.title}</h1>
            <p lang="vi" className="mt-4 max-w-[70ch] text-[17px] leading-relaxed text-slate-600">{article.summary}</p>
         </header>

         <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_260px]">
            <div lang="vi" className="min-w-0 max-w-[70ch] space-y-10">
               {article.sections.map((section) => (
                  <section key={section.id} id={section.id} className="scroll-mt-28">
                     <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{section.heading}</h2>
                     <div className="mt-4 space-y-4">
                        {section.blocks.map((block, index) => <Block key={index} block={block} />)}
                     </div>
                  </section>
               ))}

               {article.action && (
                  <div className="flex flex-col gap-4 rounded-2xl bg-emerald-800 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
                     <p className="text-base font-bold">Áp dụng ngay trên JobPilot</p>
                     <Link
                        href={article.action.href}
                        className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-50"
                     >
                        {article.action.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                     </Link>
                  </div>
               )}
            </div>

            <aside className="order-first lg:order-none">
               <nav aria-label={t("toc")} className="rounded-2xl bg-slate-50 p-5 lg:sticky lg:top-28">
                  <p className="text-sm font-bold text-slate-900">{t("inThisArticle")}</p>
                  <ol lang="vi" className="mt-2 divide-y divide-slate-200/70">
                     {article.sections.map((section) => (
                        <li key={section.id}>
                           <a href={`#${section.id}`} className="block py-2.5 text-sm text-slate-600 hover:text-emerald-800">
                              {section.heading}
                           </a>
                        </li>
                     ))}
                  </ol>
               </nav>
            </aside>
         </div>

         {related.length > 0 && (
            <section aria-labelledby="related-title" className="mt-14 border-t border-slate-200 pt-10">
               <h2 id="related-title" className="text-lg font-bold text-slate-900">{t("readNext")}</h2>
               <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                  {related.map((item) => (
                     <li key={item.slug}>
                        <Link href={`/cam-nang/${item.slug}`} className="group flex h-full flex-col rounded-2xl bg-slate-50 p-5 transition-colors hover:bg-emerald-50/60">
                           <CategoryLabel category={item.category} />
                           <span className="mt-3 text-base font-semibold leading-snug text-slate-900 group-hover:text-emerald-800" lang="vi">{item.title}</span>
                           <ReadingTime article={item} className="mt-auto pt-4" />
                        </Link>
                     </li>
                  ))}
               </ul>
            </section>
         )}
      </article>
   );
}

function Block({ block }: { block: ArticleBlock }) {
   switch (block.type) {
      case "p":
         return <p className="text-[16px] leading-8 text-slate-800">{block.text}</p>;
      case "list": {
         const ListTag = block.ordered ? "ol" : "ul";
         return (
            <ListTag className={`space-y-2 pl-6 text-[16px] leading-7 text-slate-800 ${block.ordered ? "list-decimal" : "list-disc"} marker:text-emerald-700`}>
               {block.items.map((item) => <li key={item} className="pl-1">{item}</li>)}
            </ListTag>
         );
      }
      case "tip":
         return (
            <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
               <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
               <p className="text-[15px] leading-7 text-amber-950"><strong>Mẹo: </strong>{block.text}</p>
            </div>
         );
      case "compare":
         return (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
               <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
                  <p className="flex items-center gap-1.5 text-[13px] font-bold text-rose-800">
                     <XCircle className="h-4 w-4" aria-hidden="true" /> Chưa tốt
                  </p>
                  <p className="mt-2 text-[15px] leading-7 text-rose-950">{block.bad}</p>
               </div>
               <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                  <p className="flex items-center gap-1.5 text-[13px] font-bold text-emerald-800">
                     <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Nên viết
                  </p>
                  <p className="mt-2 text-[15px] leading-7 text-emerald-950">{block.good}</p>
               </div>
            </div>
         );
   }
}
