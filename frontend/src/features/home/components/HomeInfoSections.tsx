import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, BookOpen, Bot, FileText, Search } from "lucide-react";
import cvImage from "../../../assets/banner/company/image_2.png";
import handbookImage from "../../../assets/banner/company/image_3.png";

const photoTools = [
   { key: "cv", href: "/cv-mau", icon: FileText, image: cvImage },
   { key: "handbook", href: "/cam-nang", icon: BookOpen, image: handbookImage },
] as const;

/** Khối công cụ: một thẻ lớn dẫn sang trang tiện ích, hai thẻ ảnh cho CV và cẩm nang. */
export function HomeTools() {
   const t = useTranslations("home.tools");

   return (
      <section aria-labelledby="home-tools-title" className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
         <div className="flex flex-col rounded-3xl bg-slate-100 p-6 sm:p-8">
            <h2 id="home-tools-title" className="text-3xl font-black tracking-tight text-slate-900">{t("title")}</h2>
            <p className="mb-8 mt-3 max-w-md text-[15px] leading-relaxed text-slate-700">
               {t("lead")}
            </p>
            <Link href="/tien-ich" className="mt-auto inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700">
               {t("open")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
         </div>
         {photoTools.map(({ key, href, icon: Icon, image }) => (
            <Link key={href} href={href} className="group relative min-h-[260px] overflow-hidden rounded-3xl bg-slate-800">
               <img src={image.src} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
               <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/50 to-slate-950/20" aria-hidden="true" />
               <div className="relative flex h-full flex-col p-5">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-white/20 text-white backdrop-blur">
                     <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-auto pt-16 text-xl font-black text-white">{t(`${key}.title`)}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-200">{t(`${key}.desc`)}</p>
               </div>
            </Link>
         ))}
      </section>
   );
}

const steps = [
   { key: "cv", icon: FileText },
   { key: "search", icon: Search },
   { key: "ask", icon: Bot },
] as const;

export function HowItWorks() {
   const t = useTranslations("home.steps");

   return (
      <section aria-labelledby="steps-title">
         <h2 id="steps-title" className="text-2xl font-black tracking-tight text-slate-900">{t("title")}</h2>
         <ol className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            {steps.map(({ key, icon: Icon }, index) => (
               <li key={key} className="flex gap-4">
                  <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-dashed border-emerald-700 text-emerald-800">
                     <Icon className="h-6 w-6" aria-hidden="true" />
                     <span className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-emerald-800 text-[12px] font-black text-white">{index + 1}</span>
                  </span>
                  <div>
                     <h3 className="text-base font-black text-slate-900">{t(`${key}.title`)}</h3>
                     <p className="mt-1 text-sm leading-relaxed text-slate-700">{t(`${key}.desc`)}</p>
                  </div>
               </li>
            ))}
         </ol>
      </section>
   );
}

/** Chỉ hiện với khách chưa đăng nhập. */
export function SignUpCta() {
   const t = useTranslations("home.signup");

   return (
      <section className="flex flex-col gap-5 rounded-[28px] bg-emerald-800 px-5 py-8 sm:px-10 md:flex-row md:items-center md:justify-between">
         <div className="max-w-2xl">
            <h2 className="text-2xl font-black tracking-tight text-white">{t("title")}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-emerald-100">
               {t("desc")}
            </p>
         </div>
         <Link href="/dang-ky" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-emerald-800 hover:bg-emerald-50">
            {t("button")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
         </Link>
      </section>
   );
}
