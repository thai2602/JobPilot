import { Bot, Building2, FileSearch, Newspaper, Scale, Wallet } from "lucide-react";
import type { SalaryInsights } from "../../../services/jobsApi";

const reasons = [
   {
      icon: FileSearch,
      title: "Tin tổng hợp, ghi rõ hạn nộp",
      desc: "Tin từ nhiều trang tuyển dụng được gom về một chỗ, tin còn hạn luôn xếp trước để bạn không mất công nộp nhầm.",
   },
   {
      icon: Scale,
      title: "Lương minh bạch, có số liệu",
      desc: "Xem mức lương phổ biến theo cấp bậc và ngành, tính lương net theo quy định 2026 trước khi đàm phán.",
   },
   {
      icon: Bot,
      title: "CV và trợ lý AI miễn phí",
      desc: "Tạo CV từ mẫu có sẵn hoặc nhập từ PDF cũ, nhờ trợ lý AI chấm điểm và góp ý cách viết.",
   },
];

const formatCount = (value: number | null | undefined) => (value == null ? "—" : value.toLocaleString("vi-VN"));

type Props = { insights: SalaryInsights | null; totalCompanies: number | null };

export default function WhyJobPilot({ insights, totalCompanies }: Props) {
   const stats = [
      { icon: Newspaper, value: formatCount(insights?.totalJobs), label: "Tin tuyển dụng đã tổng hợp" },
      { icon: Building2, value: formatCount(totalCompanies), label: "Doanh nghiệp có hồ sơ đầy đủ" },
      { icon: Wallet, value: insights?.overall ? `${insights.overall.median.toLocaleString("vi-VN")} tr` : "—", label: "Mức lương phổ biến" },
   ];

   return (
      <section aria-labelledby="why-title" className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
         <div>
            <h2 id="why-title" className="max-w-lg text-3xl font-black leading-tight tracking-tight text-slate-900">
               Vì sao nên bắt đầu tìm việc trên JobPilot
            </h2>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-slate-700">
               Từ lúc tìm tin, hiểu mức lương đến khi gửi CV, bạn có đủ dữ liệu và công cụ để quyết định nhanh và chắc chắn hơn.
            </p>
            <ul className="mt-10 grid grid-cols-3 gap-4">
               {stats.map(({ icon: Icon, value, label }) => (
                  <li key={label} className="flex flex-col items-center text-center sm:items-start sm:text-left">
                     <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-900 text-white">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                     </span>
                     <span className="mt-3 text-2xl font-black text-slate-900 sm:text-3xl">{value}</span>
                     <span className="mt-1 text-[13px] leading-snug text-slate-600">{label}</span>
                  </li>
               ))}
            </ul>
         </div>

         <ul className="space-y-4">
            {reasons.map(({ icon: Icon, title, desc }) => (
               <li key={title} className="flex gap-4 rounded-3xl bg-emerald-900 p-4 text-white sm:p-5">
                  <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white text-emerald-900">
                     <Icon className="h-8 w-8" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                     <h3 className="text-base font-black text-white">{title}</h3>
                     <p className="mt-1.5 text-sm leading-relaxed text-emerald-100">{desc}</p>
                  </div>
               </li>
            ))}
         </ul>
      </section>
   );
}
