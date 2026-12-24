import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useJobText } from "../../../i18n/useJobText";
import { ArrowRight, Building2, MapPin } from "lucide-react";
import { jobsApi, type ApiJob } from "../../../services/jobsApi";
import { cleanApiText } from "../../../utils/content";

const PRESETS = [8, 12, 15, 20, 30];
const DEBOUNCE_MS = 350;

type Props = {
   /** Lương gross từ bộ tính lương (đồng/tháng), để điền nhanh */
   calculatorGross: number;
};

export default function JobsBySalary({ calculatorGross }: Props) {
   const [target, setTarget] = useState("15");
   const [jobs, setJobs] = useState<ApiJob[]>([]);
   const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");

   const t = useTranslations("tools.bySalary");
   const text = useJobText();
   const targetMillions = Number(target.replace(",", ".")) || 0;
   const calculatorMillions = Math.round(calculatorGross / 100_000) / 10;

   useEffect(() => {
      if (targetMillions <= 0) {
         setJobs([]);
         setStatus("idle");
         return;
      }
      let cancelled = false;
      setStatus("loading");
      const timer = window.setTimeout(() => {
         jobsApi.nearSalary(targetMillions, 6)
            .then((data) => {
               if (cancelled) return;
               setJobs(data);
               setStatus("ready");
            })
            .catch((err: unknown) => {
               console.error("Không tải được việc làm theo mức lương", err);
               if (!cancelled) setStatus("error");
            });
      }, DEBOUNCE_MS);
      return () => {
         cancelled = true;
         window.clearTimeout(timer);
      };
   }, [targetMillions]);

   return (
      <div className="space-y-5">
         <div className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-end sm:p-6">
            <div className="sm:w-56">
               <label htmlFor="salary-target" className="text-sm font-bold text-slate-800">{t("target")}</label>
               <div className="mt-2 flex items-center rounded-2xl border border-slate-300 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-600/20">
                  <input
                     id="salary-target"
                     inputMode="decimal"
                     value={target}
                     onChange={(event) => setTarget(event.target.value.replace(/[^\d.,]/g, "").slice(0, 5))}
                     className="w-full min-w-0 flex-1 bg-transparent px-4 py-3 text-lg font-bold text-slate-900 outline-none"
                  />
                  <span className="pr-4 text-sm font-semibold text-slate-500">{t("unit")}</span>
               </div>
            </div>
            <div className="flex flex-wrap gap-2" aria-label={t("presets")}>
               {PRESETS.map((value) => (
                  <button
                     key={value}
                     type="button"
                     onClick={() => setTarget(String(value))}
                     aria-pressed={targetMillions === value}
                     className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer ${targetMillions === value ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-slate-200 text-slate-700 hover:bg-slate-50"}`}
                  >
                     {text.millions(value * 1_000_000)}
                  </button>
               ))}
               {calculatorMillions > 0 && !PRESETS.includes(calculatorMillions) && (
                  <button
                     type="button"
                     onClick={() => setTarget(String(calculatorMillions))}
                     className="rounded-full border border-dashed border-emerald-600 px-3 py-1.5 text-[13px] font-semibold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                  >
                     {t("useCalculated", { amount: text.millions(calculatorMillions * 1_000_000) })}
                  </button>
               )}
            </div>
         </div>

         <div aria-live="polite" aria-busy={status === "loading"}>
            {status === "error" && (
               <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{t("failed")}</p>
            )}
            {status === "ready" && jobs.length === 0 && (
               <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-600">
                  {t("none", { amount: text.millions(targetMillions * 1_000_000) })}
               </p>
            )}
            {(status === "loading" || jobs.length > 0) && (
               <ul className={`grid grid-cols-1 gap-3 md:grid-cols-2 transition-opacity ${status === "loading" ? "opacity-60" : ""}`}>
                  {jobs.map((job) => (
                     <li key={job.id} className="min-w-0">
                        <Link
                           href={`/tim-viec/${job.slug}`}
                           className="flex h-full flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-emerald-300 hover:bg-emerald-50/40"
                        >
                           <div className="flex items-start justify-between gap-3">
                              <p className="line-clamp-2 text-[15px] font-bold text-slate-900">{text.title(job.title)}</p>
                              <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[12px] font-bold text-emerald-800">
                                 {text.salary(job.salaryMin, job.salaryMax)}
                              </span>
                           </div>
                           <p className="flex items-center gap-1.5 text-[13px] text-slate-600">
                              <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">{cleanApiText(job.company?.name) || t("unknownCompany")}</span>
                           </p>
                           <div className="mt-auto flex items-center justify-between gap-3 text-[12px]">
                              <span className="flex min-w-0 items-center gap-1.5 text-slate-600">
                                 <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                 <span className="truncate">{text.city(cleanApiText(job.locationCity)) || t("unknownPlace")}</span>
                              </span>
                              {job.expired && (
                                 <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">{t("expired")}</span>
                              )}
                           </div>
                        </Link>
                     </li>
                  ))}
               </ul>
            )}
         </div>

         <Link href="/tim-viec" className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-800">
            {t("viewAll")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
         </Link>
      </div>
   );
}
