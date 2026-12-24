import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, Building2, MapPin, Sparkles } from "lucide-react";
import type { HomeJob } from "../homeData";
import type { SectionStatus } from "../useHomeData";
import SectionPlaceholder from "./SectionPlaceholder";

type Props = {
   status: SectionStatus;
   jobs: HomeJob[];
   personalized: boolean;
};

export default function HomeJobs({ status, jobs, personalized }: Props) {
   const t = useTranslations("home.jobs");

   return (
      <section aria-labelledby="home-jobs-title" className="space-y-5">
         <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
               <h2 id="home-jobs-title" className="flex items-center gap-2 text-2xl font-black tracking-tight text-slate-900">
                  {personalized && <Sparkles className="h-5 w-5 text-emerald-700" aria-hidden="true" />}
                  {personalized ? t("personalizedTitle") : t("latestTitle")}
               </h2>
               <p className="mt-1 text-[15px] text-slate-700">
                  {personalized ? t("personalizedDesc") : t("latestDesc")}
               </p>
            </div>
            <Link href="/tim-viec" className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-800">
               {t("viewAll")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
         </div>

         {jobs.length ? (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
               {jobs.map((job) => {
                  return (
                     <li key={job.id ?? `${job.company}-${job.title}`} className="flex min-w-0 flex-col rounded-3xl border border-slate-200 bg-white p-5">
                        <div className="flex items-start justify-between gap-3">
                           <Link
                              href={job.slug ? `/tim-viec/${job.slug}` : "/tim-viec"}
                              className="line-clamp-2 text-base font-black leading-snug text-slate-900 hover:text-emerald-800"
                           >
                              {job.title}
                           </Link>
                           {job.expired && (
                              <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[12px] font-semibold text-slate-600">{t("expired")}</span>
                           )}
                        </div>
                        <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-700">
                           <Building2 className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                           <span className="truncate">{job.company}</span>
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-700">
                           <MapPin className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                           <span className="truncate">{job.place}</span>
                        </p>
                        {job.tags.length > 0 && (
                           <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={t("moreInfo")}>
                              {job.tags.map((tag) => (
                                 <li key={tag} className="max-w-full truncate rounded-full border border-slate-200 px-2.5 py-0.5 text-[12px] text-slate-700">{tag}</li>
                              ))}
                           </ul>
                        )}
                        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                           <span className="text-[15px] font-black text-emerald-700">{job.salary}</span>
                           <Link
                              href={job.slug ? `/tim-viec/${job.slug}` : "/tim-viec"}
                              className="rounded-xl border border-emerald-700 px-3.5 py-2 text-sm font-bold text-emerald-800 hover:bg-emerald-50"
                           >
                              {t("details")}
                           </Link>
                        </div>
                     </li>
                  );
               })}
            </ul>
         ) : (
            <SectionPlaceholder status={status} />
         )}
      </section>
   );
}
