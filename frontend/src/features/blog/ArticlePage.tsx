import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Lightbulb, XCircle } from "lucide-react";
import {
   handbookCategories,
   readingMinutes,
   relatedArticles,
   type ArticleBlock,
   type HandbookArticle,
} from "./handbookArticles";
import { categoryStyles } from "./handbookStyles";

export default function ArticlePage({ article }: { article: HandbookArticle }) {
   const style = categoryStyles[article.category];
   const Icon = style.icon;
   const related = relatedArticles(article);

   return (
      <article className="pb-16">
         <nav aria-label="Đường dẫn" className="text-sm">
            <Link href="/cam-nang" className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-emerald-800">
               <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Cẩm nang
            </Link>
         </nav>

         <header className="mt-6 max-w-3xl">
            <div className="flex flex-wrap items-center gap-3">
               <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-bold ${style.badge}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" /> {handbookCategories[article.category].label}
               </span>
               <span className="flex items-center gap-1.5 text-[13px] text-slate-600">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {readingMinutes(article)} phút đọc
               </span>
            </div>
            <h1 className="mt-4 text-3xl font-black leading-tight tracking-tight text-slate-900 sm:text-4xl">{article.title}</h1>
            <p className="mt-4 text-lg leading-relaxed text-slate-700">{article.summary}</p>
         </header>

         <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_260px]">
            <div className="min-w-0 max-w-[70ch] space-y-10">
               {article.sections.map((section) => (
                  <section key={section.id} id={section.id} className="scroll-mt-28">
                     <h2 className="text-2xl font-black tracking-tight text-slate-900">{section.heading}</h2>
                     <div className="mt-4 space-y-4">
                        {section.blocks.map((block, index) => <Block key={index} block={block} />)}
                     </div>
                  </section>
               ))}

               {article.action && (
                  <div className="flex flex-col gap-4 rounded-3xl bg-emerald-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
                     <p className="text-base font-bold">Áp dụng ngay trên JobPilot</p>
                     <Link
                        href={article.action.href}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-emerald-900 hover:bg-emerald-50"
                     >
                        {article.action.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                     </Link>
                  </div>
               )}
            </div>

            <aside className="order-first lg:order-none">
               <nav aria-label="Mục lục" className="rounded-3xl border border-slate-200 bg-white p-5 lg:sticky lg:top-28">
                  <p className="text-[13px] font-extrabold uppercase tracking-wider text-slate-600">Trong bài này</p>
                  <ol className="mt-3 space-y-1">
                     {article.sections.map((section) => (
                        <li key={section.id}>
                           <a href={`#${section.id}`} className="block rounded-lg px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-emerald-800">
                              {section.heading}
                           </a>
                        </li>
                     ))}
                  </ol>
               </nav>
            </aside>
         </div>

         {related.length > 0 && (
            <section aria-labelledby="related-title" className="mt-16 border-t border-slate-200 pt-10">
               <h2 id="related-title" className="text-xl font-black text-slate-900">Đọc tiếp</h2>
               <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                  {related.map((item) => {
                     const itemStyle = categoryStyles[item.category];
                     return (
                        <li key={item.slug}>
                           <Link
                              href={`/cam-nang/${item.slug}`}
                              className="flex h-full flex-col rounded-3xl border border-slate-200 bg-white p-5 transition-colors hover:border-emerald-300"
                           >
                              <span className={`self-start rounded-full px-2.5 py-1 text-[12px] font-bold ${itemStyle.badge}`}>
                                 {handbookCategories[item.category].label}
                              </span>
                              <span className="mt-3 text-base font-black text-slate-900">{item.title}</span>
                              <span className="mt-auto pt-3 text-[13px] text-slate-600">{readingMinutes(item)} phút đọc</span>
                           </Link>
                        </li>
                     );
                  })}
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
