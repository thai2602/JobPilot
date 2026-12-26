import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useJobText } from "../../../i18n/useJobText";
import { MapPin, Newspaper, Search, Wallet, type LucideIcon } from "lucide-react";
import type { SalaryInsights } from "../../../services/jobsApi";
import { locationOptions } from "../../jobs/jobMapping";
import mascot from "../../../assets/linh_vật_web_xóa nền.png";

// Góc lõm nối phần khoét với khung, cùng màu nền trang (trắng)
const notchCorner = "pointer-events-none absolute h-7 w-7 bg-[radial-gradient(circle_at_100%_0,transparent_27.5px,#fff_28px)]";

function HeroActions() {
   const t = useTranslations("home.hero");

   return (
      <div className="flex flex-wrap gap-2 sm:gap-3">
         <Link href="/tim-viec" className="rounded-full bg-emerald-700 px-5 py-3 text-[14px] sm:px-7 sm:py-3.5 sm:text-[15px] font-bold text-white hover:bg-emerald-800">
            {t("findJobs")}
         </Link>
         <Link href="/cv-mau" className="rounded-full border border-slate-300 bg-white px-5 py-3 text-[14px] sm:px-7 sm:py-3.5 sm:text-[15px] font-bold text-slate-900 hover:bg-slate-50">
            {t("createCv")}
         </Link>
      </div>
   );
}

function HeroChip({ icon: Icon, value, label, className }: { icon: LucideIcon; value: string; label: string; className: string }) {
   return (
      <div className={`absolute flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white/95 py-2.5 pl-2.5 pr-4 shadow-[0_18px_40px_-20px_rgba(6,78,59,0.45)] ${className}`}>
         <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-700 text-white">
            <Icon className="h-5 w-5" aria-hidden="true" />
         </span>
         <span className="leading-tight">
            <span className="block text-lg font-black text-slate-900">{value}</span>
            <span className="block text-xs font-medium text-slate-500">{label}</span>
         </span>
      </div>
   );
}

/** Hero giới thiệu JobPilot ở đầu trang chủ. */
export default function HomeHero({ insights }: { insights: SalaryInsights | null }) {
   const t = useTranslations("home.hero");
   const text = useJobText();

   return (
      <HeroBackdrop
         className="justify-center sm:min-h-[500px] sm:pb-24 xl:pb-12"
         overlay={
            // Phần khoét ở góc dưới trái chứa nút; lề trái bằng lề chữ để nút thẳng hàng với tiêu đề.
            // Đặt ngoài vùng cắt của khung và lấn 1px để không lộ viền tối do khử răng cưa.
            <div className="absolute -bottom-px -left-px hidden rounded-tr-[28px] bg-white pb-px pl-[41px] pr-5 pt-5 sm:block">
               <span className={`${notchCorner} -top-7 left-0`} aria-hidden="true" />
               <span className={`${notchCorner} -right-7 bottom-0`} aria-hidden="true" />
               <HeroActions />
            </div>
         }
      >
         <div className="grid items-center gap-8 xl:grid-cols-[minmax(0,1fr)_400px]">
            <div className="max-w-2xl">
               <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700 sm:text-sm">JobPilot</p>
               <h1 className="mt-2 text-[27px] font-black leading-[1.15] sm:mt-3 tracking-tight text-slate-900 sm:text-5xl xl:text-[3.5rem]">
                  <span className="block">{t("titleLine1")}</span>
                  <span className="block text-emerald-700">{t("titleLine2")}</span>
               </h1>
               <p className="mt-3 max-w-xl text-sm sm:mt-4 leading-relaxed text-slate-600 sm:text-lg">
                  {t("lead")}
               </p>
               <div className="mt-4 sm:hidden">
                  <HeroActions />
               </div>
            </div>

            {/* Linh vật JobPilot cùng vài số liệu thật, chỉ hiện trên màn rộng */}
            <div className="relative mx-auto hidden h-[380px] w-[400px] xl:block" aria-hidden="true">
               <div className="absolute inset-x-8 inset-y-4 rounded-full border border-emerald-200/80 bg-white/60" />
               <div className="absolute inset-x-20 inset-y-16 rounded-full bg-emerald-300/40 blur-2xl" />
               <img src={mascot.src} alt="" className="relative h-full w-full object-contain drop-shadow-[0_28px_30px_rgba(6,78,59,0.22)]" />
               {insights?.totalJobs ? (
                  <HeroChip icon={Newspaper} value={text.number(insights.totalJobs)} label={t("jobPosts")} className="left-0 top-16" />
               ) : null}
               {insights?.overall ? (
                  <HeroChip icon={Wallet} value={text.shortMillions(insights.overall.median)} label={t("typicalSalary")} className="bottom-14 right-0" />
               ) : null}
            </div>
         </div>
      </HeroBackdrop>
   );
}

/** Box tìm việc đặt ở cuối trang chủ. */
export function HomeSearch({ insights }: { insights: SalaryInsights | null }) {
   const router = useRouter();
   const t = useTranslations("home.search");
   const text = useJobText();
   const [keyword, setKeyword] = useState("");
   const [location, setLocation] = useState("");

   const search = (query: string, place = location) => {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (place) params.set("dia-diem", place);
      const suffix = params.toString();
      router.push(suffix ? `/tim-viec?${suffix}` : "/tim-viec");
   };

   const submit = (event: FormEvent) => {
      event.preventDefault();
      search(keyword);
   };

   const popular = (insights?.byIndustry ?? []).slice(0, 5).map((group) => group.key);

   return (
      <HeroBackdrop className="min-h-[300px] justify-center gap-6">
         <div className="max-w-3xl">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-emerald-700">{t("eyebrow")}</p>
            <h2 className="mt-2 text-2xl font-black leading-tight tracking-tight text-slate-900 sm:text-5xl">
               {t("title")}
            </h2>
            <p className="mt-3 text-base text-slate-600 sm:text-lg">
               {insights?.totalJobs
                  ? t.rich("leadCount", {
                     count: text.number(insights.totalJobs),
                     strong: (chunks) => <strong className="font-bold text-slate-900">{chunks}</strong>,
                  })
                  : t("lead")}
            </p>
         </div>
         <div className="max-w-4xl">
            <form onSubmit={submit} role="search" className="grid grid-cols-1 gap-2 rounded-2xl border border-emerald-100 bg-white p-2 shadow-[0_18px_45px_-24px_rgba(6,78,59,0.45)] sm:grid-cols-[minmax(0,1fr)_190px_auto] sm:rounded-full">
               <label className="flex items-center gap-3 rounded-full px-4">
                  <Search className="h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
                  <span className="sr-only">{t("keyword")}</span>
                  <input
                     value={keyword}
                     onChange={(event) => setKeyword(event.target.value)}
                     placeholder={t("placeholder")}
                     className="w-full min-w-0 bg-transparent py-3 text-[15px] text-slate-900 outline-none placeholder:text-slate-500"
                  />
               </label>
               <label className="flex items-center gap-3 rounded-full px-4 sm:border-l sm:border-slate-200">
                  <MapPin className="h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
                  <span className="sr-only">{t("location")}</span>
                  <select
                     value={location}
                     onChange={(event) => setLocation(event.target.value)}
                     className="w-full min-w-0 bg-transparent py-3 text-[15px] text-slate-900 outline-none cursor-pointer"
                  >
                     <option value="">{t("anywhere")}</option>
                     {locationOptions.map((option) => <option key={option} value={option}>{text.city(option)}</option>)}
                  </select>
               </label>
               <button type="submit" className="rounded-full bg-emerald-700 px-7 py-3 text-[15px] font-bold text-white hover:bg-emerald-800 cursor-pointer">
                  {t("submit")}
               </button>
            </form>

            {popular.length > 0 && (
               <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-slate-600">{t("popular")}</span>
                  {popular.map((industry) => (
                     <button
                        key={industry}
                        type="button"
                        onClick={() => search(industry, "")}
                        className="rounded-full border border-emerald-200 bg-white/80 px-3 py-1 font-semibold text-emerald-800 hover:bg-white cursor-pointer"
                     >
                        {industry}
                     </button>
                  ))}
               </div>
            )}
         </div>
      </HeroBackdrop>
   );
}

// Khung bo góc dùng chung nền gradient cho cả hai box
function HeroBackdrop({ className, children, overlay }: { className: string; children: ReactNode; overlay?: ReactNode }) {
   return (
      <section className="relative">
         {/* Nền xanh bạc hà đều màu để phần khoét trắng luôn tách rõ khỏi khung */}
         <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#e3f0f1] via-[#f0f7f7] to-emerald-100">
            <div className="absolute -left-32 -top-40 h-96 w-96 rounded-full bg-white/80 blur-3xl" aria-hidden="true" />
            <div className="absolute -bottom-40 right-0 h-[420px] w-[520px] rounded-full bg-emerald-200/50 blur-3xl" aria-hidden="true" />
            {/* Lưới chấm mờ dần về bên trái để không đè lên chữ */}
            <div
               className="absolute inset-0 bg-[radial-gradient(#05966933_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_left,black,transparent_65%)]"
               aria-hidden="true"
            />
            <div className={`relative flex flex-col px-4 py-6 sm:px-10 sm:py-12 ${className}`}>
               {children}
            </div>
         </div>
         {overlay}
      </section>
   );
}
