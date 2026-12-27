import { Bot, Building2, FileSearch, Newspaper, Scale, Wallet } from "lucide-react";
import type { SalaryInsights } from "../../../services/jobsApi";
import { useTranslations } from "next-intl";
import { useJobText } from "../../../i18n/useJobText";

const reasons = [
   { key: "sources", icon: FileSearch },
   { key: "salary", icon: Scale },
   { key: "ai", icon: Bot },
] as const;

type Props = { insights: SalaryInsights | null; totalCompanies: number | null };

export default function WhyJobPilot({ insights, totalCompanies }: Props) {
   const t = useTranslations("home.why");
   const text = useJobText();
   const formatCount = (value: number | null | undefined) => (value == null ? "—" : text.number(value));

   const stats = [
      { icon: Newspaper, value: formatCount(insights?.totalJobs), label: t("statJobs") },
      { icon: Building2, value: formatCount(totalCompanies), label: t("statCompanies") },
      { icon: Wallet, value: insights?.overall ? text.shortMillions(insights.overall.median) : "—", label: t("statSalary") },
   ];

   return (
      <section aria-labelledby="why-title" className="grid grid-cols-1 gap-6 sm:gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
         <div>
            <h2 id="why-title" className="max-w-lg text-2xl sm:text-3xl font-black leading-tight tracking-tight text-slate-900">
               {t("title")}
            </h2>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-slate-700">
               {t("lead")}
            </p>
            <ul className="mt-6 sm:mt-10 grid grid-cols-3 gap-3 sm:gap-4">
               {stats.map(({ icon: Icon, value, label }) => (
                  <li key={label} className="flex flex-col items-center text-center sm:items-start sm:text-left">
                     <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-800 text-white">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                     </span>
                     <span className="mt-3 text-2xl font-black text-slate-900 sm:text-3xl">{value}</span>
                     <span className="mt-1 text-[13px] leading-snug text-slate-600">{label}</span>
                  </li>
               ))}
            </ul>
         </div>

         <ul className="space-y-3 sm:space-y-4">
            {reasons.map(({ key, icon: Icon }) => (
               <li key={key} className="flex gap-3 sm:gap-4 rounded-2xl sm:rounded-3xl bg-emerald-800 p-3.5 text-white sm:p-5">
                  <span className="grid h-12 w-12 sm:h-16 sm:w-16 shrink-0 place-items-center rounded-xl sm:rounded-2xl bg-white text-emerald-800">
                     <Icon className="h-6 w-6 sm:h-8 sm:w-8" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                     <h3 className="text-base font-black text-white">{t(`${key}.title`)}</h3>
                     <p className="mt-1.5 text-sm leading-relaxed text-emerald-100">{t(`${key}.desc`)}</p>
                  </div>
               </li>
            ))}
         </ul>
      </section>
   );
}
