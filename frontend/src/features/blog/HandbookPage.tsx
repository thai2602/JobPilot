'use client';

import { useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Search, X } from "lucide-react";
import {
   handbookArticles,
   handbookCategories,
   type HandbookArticle,
   type HandbookCategory,
} from "./handbookArticles";
import { CategoryLabel, ReadingTime, handbookPanelClass } from "./HandbookLabels";

/** Bỏ dấu để tìm "phong van" vẫn ra "phỏng vấn". */
const normalize = (value: string) =>
   value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");

const searchableText = (article: HandbookArticle, categoryName: string) =>
   normalize([article.title, article.summary, handbookCategories[article.category].label, categoryName, ...article.sections.map((s) => s.heading)].join(" "));

const categoryKeys = (Object.keys(handbookCategories) as HandbookCategory[])
   .filter((key) => handbookArticles.some((article) => article.category === key));

export default function HandbookPage() {
   const t = useTranslations("handbook");
   const [query, setQuery] = useState("");
   const [category, setCategory] = useState<HandbookCategory | null>(null);

   const results = useMemo(() => {
      const needle = normalize(query.trim());
      return handbookArticles.filter((article) =>
         (!category || article.category === category) && (!needle || searchableText(article, t(`categories.${article.category}`)).includes(needle)));
   }, [query, category, t]);

   const isFiltering = Boolean(query.trim() || category);
   const [lead, ...picks] = isFiltering ? [] : handbookArticles.filter((article) => article.featured);
   const rows = isFiltering ? results : results.filter((article) => !article.featured);

   return (
      <div className={handbookPanelClass}>
         <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
               <h1 className="text-3xl font-bold tracking-tight text-slate-900">{t("title")}</h1>
               <p className="mt-2 text-[15px] text-slate-600">{t("subtitle")}</p>
            </div>
            <div className="relative w-full md:max-w-xs">
               <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
               <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t("searchPlaceholder")}
                  aria-label={t("search")}
                  className="w-full rounded-full border border-slate-200 bg-white py-2.5 pl-11 pr-11 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 [&::-webkit-search-cancel-button]:hidden"
               />
               {query && (
                  <button
                     type="button"
                     onClick={() => setQuery("")}
                     aria-label={t("clearSearch")}
                     className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-slate-500 hover:bg-slate-100"
                  >
                     <X className="h-4 w-4" aria-hidden="true" />
                  </button>
               )}
            </div>
         </header>

         <div className="mt-8 flex gap-6 overflow-x-auto border-b border-slate-200 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label={t("filter")}>
            <Tab label={t("all")} active={!category} onClick={() => setCategory(null)} />
            {categoryKeys.map((key) => (
               <Tab
                  key={key}
                  label={t(`categories.${key}`)}
                  active={category === key}
                  onClick={() => setCategory(category === key ? null : key)}
               />
            ))}
         </div>

         {lead && (
            <section aria-label={t("readFirst")} className="mt-8 grid gap-8 border-b border-slate-200 pb-10 lg:grid-cols-[3fr_2fr] lg:gap-10">
               <Link href={`/cam-nang/${lead.slug}`} className="group flex flex-col justify-end rounded-3xl bg-slate-50 p-6 transition-colors hover:bg-emerald-50/60 sm:p-8">
                  <CategoryLabel category={lead.category} />
                  <h2 lang="vi" className="mt-4 text-2xl font-bold leading-snug tracking-tight text-slate-900 group-hover:text-emerald-800 sm:text-3xl">
                     {lead.title}
                  </h2>
                  <p lang="vi" className="mt-3 text-[15px] leading-relaxed text-slate-600">{lead.summary}</p>
                  <ReadingTime article={lead} className="mt-6" />
               </Link>

               {picks.length > 0 && (
                  <div>
                     <h2 className="text-lg font-bold text-slate-900">{t("readFirst")}</h2>
                     <ul className="mt-2 divide-y divide-slate-100">
                        {picks.map((article) => (
                           <li key={article.slug}>
                              <Link href={`/cam-nang/${article.slug}`} className="group block py-4">
                                 <CategoryLabel category={article.category} />
                                 <h3 className="mt-2 text-base font-semibold leading-snug text-slate-900 group-hover:text-emerald-800" lang="vi">{article.title}</h3>
                                 <ReadingTime article={article} className="mt-2" />
                              </Link>
                           </li>
                        ))}
                     </ul>
                  </div>
               )}
            </section>
         )}

         <section aria-labelledby="all-title" className="mt-10">
            <h2 id="all-title" className="text-lg font-bold text-slate-900" aria-live="polite">
               {isFiltering ? t("results", { count: results.length }) : t("others")}
            </h2>
            {rows.length > 0 ? (
               <ul className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {rows.map((article) => (
                     <li key={article.slug}>
                        <Link href={`/cam-nang/${article.slug}`} className="group flex h-full flex-col rounded-2xl bg-slate-50 p-5 transition-colors hover:bg-emerald-50/60">
                           <CategoryLabel category={article.category} />
                           <h3 className="mt-3 text-base font-semibold leading-snug text-slate-900 group-hover:text-emerald-800" lang="vi">{article.title}</h3>
                           <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600" lang="vi">{article.summary}</p>
                           <ReadingTime article={article} className="mt-auto pt-4" />
                        </Link>
                     </li>
                  ))}
               </ul>
            ) : (
               <div className="py-12 text-center">
                  <p className="text-[15px] font-semibold text-slate-900">{t("empty")}</p>
                  <button
                     type="button"
                     onClick={() => { setQuery(""); setCategory(null); }}
                     className="mt-3 cursor-pointer text-sm font-semibold text-emerald-700 hover:underline"
                  >
                     {t("showAll")}
                  </button>
               </div>
            )}
         </section>
      </div>
   );
}

function Tab({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
   return (
      <button
         type="button"
         aria-pressed={active}
         onClick={onClick}
         className={`shrink-0 cursor-pointer border-b-2 pb-3 text-sm font-semibold transition-colors ${active ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-900"}`}
      >
         {label}
      </button>
   );
}
