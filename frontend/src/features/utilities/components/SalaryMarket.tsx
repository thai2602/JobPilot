import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useJobText } from "../../../i18n/useJobText";
import { jobsApi, type SalaryGroup, type SalaryInsights } from "../../../services/jobsApi";

type View = "level" | "industry";


/** Làm tròn mốc cuối thang lên bội số 10 cho dễ đọc. */
const niceMax = (value: number) => Math.max(10, Math.ceil(value / 10) * 10);

type Props = {
   /** Lương gross của người dùng (đồng/tháng) từ bộ tính lương; 0 thì không vẽ mốc */
   userGross: number;
};

export default function SalaryMarket({ userGross }: Props) {
   const [insights, setInsights] = useState<SalaryInsights | null>(null);
   const [error, setError] = useState(false);
   const [view, setView] = useState<View>("level");
   const t = useTranslations("tools.market");
   const text = useJobText();

   useEffect(() => {
      let cancelled = false;
      jobsApi.salaryInsights()
         .then((data) => { if (!cancelled) setInsights(data); })
         .catch((err: unknown) => {
            console.error("Không tải được thống kê lương", err);
            if (!cancelled) setError(true);
         });
      return () => { cancelled = true; };
   }, []);

   if (error) {
      return (
         <p role="alert" className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" /> {t("failed")}
         </p>
      );
   }

   if (!insights) {
      return <div className="h-72 animate-pulse rounded-3xl bg-slate-100" aria-label={t("loading")} />;
   }

   const rows = view === "level"
      ? insights.byLevel.map((group) => ({ ...group, label: text.jobLevel(group.key) }))
      : [...insights.byIndustry].sort((a, b) => b.median - a.median).map((group) => ({ ...group, label: group.key }));
   const userMillions = userGross / 1_000_000;
   const scaleMax = niceMax(Math.max(...rows.map((row) => row.p75), userMillions > 0 && userMillions <= 200 ? userMillions : 0));
   const percent = (value: number) => `${Math.min(100, (value / scaleMax) * 100)}%`;
   const showMarker = userMillions > 0 && userMillions <= scaleMax;

   return (
      <div className="space-y-5">
         {insights.overall && (
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
               <Stat label={t("median")} value={text.shortMillions(insights.overall.median)} />
               <Stat label={t("middleHalf")} value={`${text.shortMillions(insights.overall.p25)} – ${text.shortMillions(insights.overall.p75)}`} />
               <Stat label={t("disclosed")} value={`${text.number(insights.jobsWithSalary)}/${text.number(insights.totalJobs)}`} />
            </dl>
         )}

         <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
               <div role="tablist" aria-label={t("viewBy")} className="inline-flex rounded-2xl bg-slate-100 p-1">
                  {([["level", t("byLevel")], ["industry", t("byIndustry")]] as const).map(([key, label]) => (
                     <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={view === key}
                        onClick={() => setView(key)}
                        className={`rounded-xl px-4 py-2 text-sm font-bold transition-colors cursor-pointer ${view === key ? "bg-white text-emerald-800 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                     >
                        {label}
                     </button>
                  ))}
               </div>
               <Legend showMarker={showMarker} />
            </div>

            <ul className="mt-5 space-y-4" role="tabpanel">
               {rows.map((row) => (
                  <RangeRow key={row.key} row={row} percent={percent} markerAt={showMarker ? percent(userMillions) : null} />
               ))}
            </ul>

            <div className="mt-3 flex justify-between pl-0 text-[12px] text-slate-500 sm:pl-[200px]" aria-hidden="true">
               <span>0</span>
               <span>{text.shortMillions(scaleMax / 2)}</span>
               <span>{text.shortMillions(scaleMax)}</span>
            </div>
         </div>

         <p className="text-[13px] text-slate-600">
            {t("note")}
         </p>
      </div>
   );
}

function Stat({ label, value }: { label: string; value: string }) {
   return (
      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
         <dt className="text-[13px] text-slate-600">{label}</dt>
         <dd className="mt-1 text-xl font-black text-slate-900">{value}</dd>
      </div>
   );
}

function Legend({ showMarker }: { showMarker: boolean }) {
   const t = useTranslations("tools.market");

   return (
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-600">
         <li className="flex items-center gap-1.5"><span className="h-2.5 w-5 rounded-full bg-emerald-200" aria-hidden="true" /> {t("legendHalf")}</li>
         <li className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full border-2 border-white bg-emerald-700 ring-1 ring-emerald-700" aria-hidden="true" /> {t("legendMedian")}</li>
         {showMarker && <li className="flex items-center gap-1.5"><span className="h-3 w-0.5 bg-rose-600" aria-hidden="true" /> {t("legendYours")}</li>}
      </ul>
   );
}

function RangeRow({ row, percent, markerAt }: {
   row: SalaryGroup & { label: string };
   percent: (value: number) => string;
   markerAt: string | null;
}) {
   const t = useTranslations("tools.market");
   const text = useJobText();

   return (
      <li className="grid grid-cols-1 gap-1.5 sm:grid-cols-[188px_minmax(0,1fr)] sm:items-center sm:gap-3">
         <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900" title={row.label}>{row.label}</p>
            <p className="text-[12px] text-slate-600">
               {t("rowSummary", { median: text.shortMillions(row.median), count: row.count })}
            </p>
         </div>
         <div
            className="relative h-7"
            role="img"
            aria-label={t("rowLabel", { label: row.label, median: text.shortMillions(row.median), low: text.shortMillions(row.p25), high: text.shortMillions(row.p75) })}
         >
            <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-slate-100" />
            <div
               className="absolute top-1/2 h-3 -translate-y-1/2 rounded-full bg-emerald-200"
               style={{ left: percent(row.p25), width: `calc(${percent(row.p75)} - ${percent(row.p25)})`, minWidth: 6 }}
            />
            <div
               className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-emerald-700 shadow"
               style={{ left: percent(row.median) }}
            />
            {markerAt && <div className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-rose-600" style={{ left: markerAt }} />}
         </div>
      </li>
   );
}
