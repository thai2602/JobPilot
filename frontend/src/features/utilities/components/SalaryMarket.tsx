import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { jobsApi, type SalaryGroup, type SalaryInsights } from "../../../services/jobsApi";
import { jobLevelLabels } from "../../jobs/jobMapping";

type View = "level" | "industry";

const formatMillions = (value: number) => `${value.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} tr`;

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
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" /> Chưa tải được thống kê lương. Vui lòng thử lại sau.
         </p>
      );
   }

   if (!insights) {
      return <div className="h-72 animate-pulse rounded-3xl bg-slate-100" aria-label="Đang tải thống kê lương" />;
   }

   const rows = view === "level"
      ? insights.byLevel.map((group) => ({ ...group, label: jobLevelLabels[group.key] ?? group.key }))
      : [...insights.byIndustry].sort((a, b) => b.median - a.median).map((group) => ({ ...group, label: group.key }));
   const userMillions = userGross / 1_000_000;
   const scaleMax = niceMax(Math.max(...rows.map((row) => row.p75), userMillions > 0 && userMillions <= 200 ? userMillions : 0));
   const percent = (value: number) => `${Math.min(100, (value / scaleMax) * 100)}%`;
   const showMarker = userMillions > 0 && userMillions <= scaleMax;

   return (
      <div className="space-y-5">
         {insights.overall && (
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
               <Stat label="Lương phổ biến nhất (trung vị)" value={formatMillions(insights.overall.median)} />
               <Stat label="Một nửa số tin nằm trong khoảng" value={`${formatMillions(insights.overall.p25)} – ${formatMillions(insights.overall.p75)}`} />
               <Stat label="Tin công khai mức lương" value={`${insights.jobsWithSalary.toLocaleString("vi-VN")}/${insights.totalJobs.toLocaleString("vi-VN")}`} />
            </dl>
         )}

         <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
               <div role="tablist" aria-label="Xem theo" className="inline-flex rounded-2xl bg-slate-100 p-1">
                  {([["level", "Theo cấp bậc"], ["industry", "Theo ngành"]] as const).map(([key, label]) => (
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
               <span>{scaleMax / 2} tr</span>
               <span>{scaleMax} tr</span>
            </div>
         </div>

         <p className="text-[13px] text-slate-600">
            Tính trên mức giữa khoảng lương của các tin trên JobPilot (gồm cả tin đã hết hạn), bỏ qua tin ghi lương bất thường.
            Đây là mặt bằng lương được đăng tuyển, không phải khảo sát thu nhập thực tế.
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
   return (
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-600">
         <li className="flex items-center gap-1.5"><span className="h-2.5 w-5 rounded-full bg-emerald-200" aria-hidden="true" /> 50% số tin</li>
         <li className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full border-2 border-white bg-emerald-700 ring-1 ring-emerald-700" aria-hidden="true" /> Trung vị</li>
         {showMarker && <li className="flex items-center gap-1.5"><span className="h-3 w-0.5 bg-rose-600" aria-hidden="true" /> Lương gross của bạn</li>}
      </ul>
   );
}

function RangeRow({ row, percent, markerAt }: {
   row: SalaryGroup & { label: string };
   percent: (value: number) => string;
   markerAt: string | null;
}) {
   return (
      <li className="grid grid-cols-1 gap-1.5 sm:grid-cols-[188px_minmax(0,1fr)] sm:items-center sm:gap-3">
         <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900" title={row.label}>{row.label}</p>
            <p className="text-[12px] text-slate-600">
               {formatMillions(row.median)} · {row.count} tin
            </p>
         </div>
         <div
            className="relative h-7"
            role="img"
            aria-label={`${row.label}: trung vị ${formatMillions(row.median)}, một nửa số tin từ ${formatMillions(row.p25)} đến ${formatMillions(row.p75)}`}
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
