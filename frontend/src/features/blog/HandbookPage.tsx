'use client';

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Search, X } from "lucide-react";
import {
   handbookArticles,
   handbookCategories,
   readingMinutes,
   type HandbookArticle,
   type HandbookCategory,
} from "./handbookArticles";
import { categoryStyles } from "./handbookStyles";

/** Bỏ dấu để tìm "phong van" vẫn ra "phỏng vấn". */
const normalize = (value: string) =>
   value.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");

const searchableText = (article: HandbookArticle) =>
   normalize([article.title, article.summary, handbookCategories[article.category].label, ...article.sections.map((s) => s.heading)].join(" "));

const categoryKeys = Object.keys(handbookCategories) as HandbookCategory[];

export default function HandbookPage() {
   const [query, setQuery] = useState("");
   const [category, setCategory] = useState<HandbookCategory | null>(null);

   const counts = useMemo(() => {
      const map = new Map<HandbookCategory, number>();
      handbookArticles.forEach((article) => map.set(article.category, (map.get(article.category) ?? 0) + 1));
      return map;
   }, []);

   const results = useMemo(() => {
      const needle = normalize(query.trim());
      return handbookArticles.filter((article) =>
         (!category || article.category === category) && (!needle || searchableText(article).includes(needle)));
   }, [query, category]);

   const isFiltering = Boolean(query.trim() || category);
   const featured = isFiltering ? [] : handbookArticles.filter((article) => article.featured);
   const rest = isFiltering ? results : results.filter((article) => !article.featured);

   return (
      <div className="space-y-8 pb-16">
         <header className="max-w-3xl">
            <p className="text-sm font-bold uppercase tracking-wider text-emerald-700">Cẩm nang</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">Hướng dẫn tìm việc, từ CV đến offer</h1>
            <p className="mt-3 text-base leading-relaxed text-slate-700">
               Những bài hướng dẫn ngắn, thực tế cho từng bước: viết CV, chuẩn bị phỏng vấn, hiểu bảng lương và chọn nơi làm việc phù hợp.
            </p>
         </header>

         <div className="space-y-4">
            <div className="relative max-w-xl">
               <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
               <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Tìm bài viết, ví dụ: phỏng vấn, lương net…"
                  aria-label="Tìm bài viết"
                  className="w-full rounded-2xl border border-slate-300 bg-white py-3 pl-11 pr-11 text-[15px] text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
               />
               {query && (
                  <button
                     type="button"
                     onClick={() => setQuery("")}
                     aria-label="Xóa từ khóa"
                     className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                     <X className="h-4 w-4" aria-hidden="true" />
                  </button>
               )}
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc theo chủ đề">
               <CategoryChip label="Tất cả" count={handbookArticles.length} active={!category} onClick={() => setCategory(null)} />
               {categoryKeys.filter((key) => counts.get(key)).map((key) => (
                  <CategoryChip
                     key={key}
                     label={handbookCategories[key].label}
                     count={counts.get(key) ?? 0}
                     active={category === key}
                     onClick={() => setCategory(category === key ? null : key)}
                  />
               ))}
            </div>
         </div>

         {featured.length > 0 && (
            <section aria-labelledby="featured-title" className="space-y-4">
               <h2 id="featured-title" className="text-xl font-black text-slate-900">Nên đọc trước</h2>
               <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {featured.map((article) => <ArticleCard key={article.slug} article={article} prominent />)}
               </div>
            </section>
         )}

         <section aria-labelledby="all-title" className="space-y-4">
            <h2 id="all-title" className="text-xl font-black text-slate-900" aria-live="polite">
               {isFiltering ? `${results.length} bài viết phù hợp` : "Tất cả bài viết"}
            </h2>
            {rest.length > 0 ? (
               <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {rest.map((article) => <ArticleCard key={article.slug} article={article} />)}
               </div>
            ) : (
               <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
                  <p className="text-[15px] font-bold text-slate-900">Chưa có bài viết phù hợp</p>
                  <p className="mt-1 text-sm text-slate-600">Thử từ khóa khác hoặc xem tất cả chủ đề.</p>
                  <button
                     type="button"
                     onClick={() => { setQuery(""); setCategory(null); }}
                     className="mt-4 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800 cursor-pointer"
                  >
                     Xem tất cả bài viết
                  </button>
               </div>
            )}
         </section>
      </div>
   );
}

function CategoryChip({ label, count, active, onClick }: { label: string; count: number; active: boolean; onClick: () => void }) {
   return (
      <button
         type="button"
         aria-pressed={active}
         onClick={onClick}
         className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition-colors cursor-pointer ${active ? "border-emerald-700 bg-emerald-700 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
      >
         {label}
         <span className={`text-[12px] font-semibold ${active ? "text-emerald-100" : "text-slate-500"}`}>{count}</span>
      </button>
   );
}

function ArticleCard({ article, prominent }: { article: HandbookArticle; prominent?: boolean }) {
   const style = categoryStyles[article.category];
   const Icon = style.icon;
   return (
      <Link
         href={`/cam-nang/${article.slug}`}
         className="group flex h-full flex-col rounded-3xl border border-slate-200 bg-white p-5 transition-colors hover:border-emerald-300 hover:bg-emerald-50/30"
      >
         <div className="flex items-center gap-3">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${style.tile}`}>
               <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${style.badge}`}>{handbookCategories[article.category].label}</span>
         </div>
         <h3 className={`mt-4 font-black tracking-tight text-slate-900 group-hover:text-emerald-800 ${prominent ? "text-lg" : "text-base"}`}>
            {article.title}
         </h3>
         <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-700">{article.summary}</p>
         <div className="mt-auto flex items-center justify-between pt-4 text-[13px]">
            <span className="flex items-center gap-1.5 text-slate-600">
               <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {readingMinutes(article)} phút đọc
            </span>
            <span className="flex items-center gap-1 font-bold text-emerald-700">
               Đọc bài <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
         </div>
      </Link>
   );
}
