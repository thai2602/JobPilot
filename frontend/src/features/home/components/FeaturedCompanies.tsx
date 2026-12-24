import { useRef } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useJobText } from "../../../i18n/useJobText";
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { jobCountLabel, type CompanyItem } from "../../companies/companyMapping";
import type { SectionStatus } from "../useHomeData";
import SectionPlaceholder from "./SectionPlaceholder";

function CompanyPhotoCard({ company }: { company: CompanyItem }) {
   const companyText = useTranslations("companyData");

   return (
      <Link
         href={`/cong-ty/${company.slug}`}
         className="group relative block aspect-[3/4] overflow-hidden rounded-3xl bg-slate-800"
      >
         <img
            src={company.image}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
         />
         <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/40 to-transparent" aria-hidden="true" />
         <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[12px] font-bold text-slate-900">
            {jobCountLabel(company, companyText)}
         </span>
         <div className="absolute inset-x-0 bottom-0 p-4">
            <img src={company.logo} alt="" className="h-10 w-10 rounded-xl bg-white object-contain p-1" loading="lazy" />
            <h3 className="mt-3 line-clamp-2 text-base font-black leading-snug text-white">{company.name}</h3>
            <p className="mt-1 truncate text-[13px] text-slate-200">{company.field}</p>
            <p className="mt-1 flex items-center gap-1 text-[13px] text-slate-200">
               <MapPin className="h-3.5 w-3.5 shrink-0 text-rose-300" aria-hidden="true" />
               <span className="truncate">{company.location}</span>
            </p>
         </div>
      </Link>
   );
}

export default function FeaturedCompanies({ status, companies, total }: {
   status: SectionStatus;
   companies: CompanyItem[];
   total: number | null;
}) {
   const t = useTranslations("home.companies");
   const text = useJobText();
   const rowRef = useRef<HTMLUListElement>(null);
   const scrollBy = (direction: 1 | -1) => {
      const row = rowRef.current;
      if (row) row.scrollBy({ left: direction * row.clientWidth * 0.8, behavior: "smooth" });
   };

   return (
      <section aria-labelledby="home-companies-title" className="rounded-[28px] bg-slate-100 px-5 py-8 sm:px-8 sm:py-10">
         <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <h2 id="home-companies-title" className="text-3xl font-black tracking-tight text-slate-900">{t("title")}</h2>
            <p className="max-w-md text-[15px] leading-relaxed text-slate-700">
               {t("lead")}
            </p>
         </div>

         {companies.length ? (
            <ul
               ref={rowRef}
               className="mt-6 grid snap-x snap-mandatory auto-cols-[78%] grid-flow-col gap-4 overflow-x-auto pb-2 [scrollbar-width:none] sm:auto-cols-[calc((100%-1rem)/2)] lg:auto-cols-[calc((100%-3rem)/4)]"
            >
               {companies.map((company) => (
                  <li key={company.slug} className="snap-start"><CompanyPhotoCard company={company} /></li>
               ))}
            </ul>
         ) : (
            <div className="mt-6"><SectionPlaceholder status={status} /></div>
         )}

         <div className="mt-6 flex items-center justify-between gap-3">
            <Link href="/cong-ty" className="rounded-full bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700">
               {total ? t("viewCount", { count: text.number(total) }) : t("viewDirectory")}
            </Link>
            {companies.length > 1 && (
               <div className="flex gap-2">
                  <button type="button" onClick={() => scrollBy(-1)} aria-label={t("previous")} className="grid h-10 w-10 place-items-center rounded-full border border-slate-400 text-slate-800 hover:bg-white cursor-pointer">
                     <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => scrollBy(1)} aria-label={t("next")} className="grid h-10 w-10 place-items-center rounded-full border border-slate-400 text-slate-800 hover:bg-white cursor-pointer">
                     <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
               </div>
            )}
         </div>
      </section>
   );
}
