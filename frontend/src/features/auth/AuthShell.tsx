import Link from "next/link";
import { useTranslations } from "next-intl";
import LanguageToggle from "../../components/LanguageToggle";
import type { ReactNode } from "react";
import logoImg from "../../assets/logo/Screenshot_2026-05-07_133557-removebg-preview.png";

const logoSrc = typeof logoImg === "string" ? logoImg : (logoImg as { src: string }).src;

// Kiểu dùng chung cho form đăng nhập / đăng ký.
export const authLabelClass = "mb-2 block text-[13px] font-medium text-slate-500";
export const authInputClass =
   "w-full rounded-full border border-slate-200 bg-white px-5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";
export const authIconClass = "pointer-events-none absolute left-4 top-1/2 h-[15px] w-[15px] -translate-y-1/2 text-slate-500";
export const authToggleClass = "absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700";
export const authPrimaryButtonClass =
   "flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-br from-emerald-600 to-emerald-700 px-5 py-3.5 text-[15px] font-semibold text-white transition hover:from-emerald-700 hover:to-emerald-800 disabled:cursor-not-allowed disabled:opacity-80";
export const authSecondaryButtonClass =
   "flex w-full items-center justify-center gap-2.5 rounded-full bg-slate-100 px-5 py-3.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-80";
export const authLinkClass = "font-semibold text-emerald-700 hover:underline";

export function AuthDivider() {
   const t = useTranslations("auth");

   return (
      <div className="flex items-center gap-3">
         <div className="h-px flex-1 bg-slate-200" />
         <span className="text-xs text-slate-500">{t("or")}</span>
         <div className="h-px flex-1 bg-slate-200" />
      </div>
   );
}

export function GoogleIcon() {
   return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
         <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
         <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
         <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
         <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
      </svg>
   );
}

interface AuthShellProps {
   /** Nội dung panel trang trí bên trái (ẩn trên mobile). */
   aside: ReactNode;
   children: ReactNode;
}

export default function AuthShell({ aside, children }: AuthShellProps) {
   const t = useTranslations("auth");

   return (
      <div className="flex min-h-screen items-center justify-center bg-slate-200/70 px-4 py-8 md:py-12">
         <div className="grid w-full max-w-5xl gap-4 rounded-[32px] bg-white p-3 shadow-sm md:grid-cols-2 md:p-4">
            <aside className="relative hidden min-h-[560px] flex-col justify-between overflow-hidden rounded-[24px] bg-gradient-to-br from-slate-50 via-emerald-50 to-slate-100 p-10 md:flex">
               <div aria-hidden="true" className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-emerald-200/30 blur-3xl" />
               <div aria-hidden="true" className="absolute -bottom-10 left-1/4 h-44 w-44 rounded-full bg-emerald-300/20 blur-3xl" />
               <div className="relative flex flex-1 flex-col justify-between gap-8">{aside}</div>
            </aside>

            <div className="relative flex items-center justify-center px-4 py-8 sm:px-8 md:px-10">
               <LanguageToggle className="absolute right-2 top-2" />
               <div className="w-full max-w-sm">
                  <Link href="/" className="mx-auto mb-6 flex w-fit items-center gap-2" aria-label={t("homeLink")}>
                     <img src={logoSrc} alt="" className="h-7 w-7 object-contain" />
                     <span className="text-base font-semibold text-slate-900">JobPilot</span>
                  </Link>
                  {children}
               </div>
            </div>
         </div>
      </div>
   );
}
