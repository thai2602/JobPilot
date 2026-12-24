import Link from "next/link";
import { useTranslations } from "next-intl";
import { BookOpen, Clock } from "lucide-react";
import { handbookArticles, handbookCategories, readingMinutes } from "../../blog/handbookArticles";
import { categoryStyles } from "../../blog/handbookStyles";

const featured = handbookArticles.filter((article) => article.featured).slice(0, 3);

export default function CareerArticles() {
   const t = useTranslations("careerArticles");

   return (
      <section className="space-y-6">
         <div className="flex items-center justify-between flex-wrap gap-4">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2.5">
               <BookOpen className="w-6 h-6 text-slate-500" aria-hidden="true" /> {t("title")}
            </h2>
            <Link href="/cam-nang" className="text-[13px] font-extrabold text-emerald-700 hover:text-emerald-800 hover:underline">{t("viewAll")}</Link>
         </div>

         <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featured.map((article) => {
               const style = categoryStyles[article.category];
               const Icon = style.icon;
               return (
                  <Link
                     key={article.slug}
                     href={`/cam-nang/${article.slug}`}
                     className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-emerald-300"
                  >
                     <div className="flex items-center gap-3">
                        <span className={`grid h-10 w-10 place-items-center rounded-2xl ${style.tile}`}>
                           <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${style.badge}`}>{handbookCategories[article.category].label}</span>
                     </div>
                     <h3 className="mt-4 text-base font-black leading-snug text-slate-900 group-hover:text-emerald-800">{article.title}</h3>
                     <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-slate-700">{article.summary}</p>
                     <span className="mt-auto flex items-center gap-1.5 pt-4 text-[12px] text-slate-600">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {t("minutes", { count: readingMinutes(article) })}
                     </span>
                  </Link>
               );
            })}
         </div>
      </section>
   );
}
