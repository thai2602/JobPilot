'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isAuthRoute, isCvEditorRoute } from "../utils/routes";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import logoImg from "../assets/logo/Screenshot_2026-05-07_133557-removebg-preview.png";
import { readAuthUser, subscribeAuthUserChange, type AuthUser } from "../utils/auth";

export default function Footer() {
   const t = useTranslations("footer");
   const tNav = useTranslations("nav");
   const pathname = usePathname();
   const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
   const logoSrc = typeof logoImg === 'string' ? logoImg : (logoImg as any).src;

   useEffect(() => {
      setCurrentUser(readAuthUser());
      return subscribeAuthUserChange(setCurrentUser);
   }, []);

   const accountLinks = currentUser
      ? [
         { label: tNav("accountCenter"), href: "/ho-so-nguoi-dung" },
         { label: tNav("myCvs"), href: "/cv-cua-toi" },
         { label: tNav("savedJobs"), href: "/viec-lam-da-luu" },
      ]
      : [
         { label: tNav("login"), href: "/dang-nhap" },
         { label: tNav("register"), href: "/dang-ky" },
      ];

   if (isCvEditorRoute(pathname) || isAuthRoute(pathname)) {
      return null;
   }

   return (
      <footer className="relative mt-16 px-3">
         <div className="max-w-[1200px] mx-auto">
            <div className="rounded-[12px] border border-gray-200/60 bg-white px-6 py-12 md:px-8">
               <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
                  {/* Brand */}
                  <div>
                     <div className="flex items-center gap-2.5 mb-4">
                        <img
                           src={logoSrc}
                           alt="JobPilot Logo"
                           className="h-9 w-9 object-contain"
                        />
                        <p className="text-base font-bold text-slate-900">JobPilot</p>
                     </div>
                     <p className="text-sm text-gray-600 leading-relaxed">
                        {t("tagline")}
                     </p>
                  </div>

                  {/* Services */}
                  <div>
                     <h4 className="text-sm font-semibold text-slate-900 mb-4">{t("tools")}</h4>
                     <ul className="flex flex-col gap-2.5">
                        {[
                           { label: tNav("findJobs"), href: "/tim-viec" },
                           { label: tNav("cvTemplates"), href: "/cv-mau" },
                           { label: t("salaryTools"), href: "/tien-ich" },
                           { label: tNav("handbook"), href: "/cam-nang" },
                        ].map((item, i) => {
                           const isActive = pathname === item.href;
                           return (
                              <li key={i}>
                                 <Link
                                    href={item.href}
                                    className={`text-sm transition-all duration-200 font-medium ${isActive
                                       ? "text-[#0f4c51] font-semibold"
                                       : "text-gray-600 hover:text-[#0f4c51] hover:font-semibold"
                                       }`}
                                 >
                                    {item.label}
                                 </Link>
                              </li>
                           );
                        })}
                     </ul>
                  </div>

                  {/* Account */}
                  <div>
                     <h4 className="text-sm font-semibold text-slate-900 mb-4">{t("account")}</h4>
                     <ul className="flex flex-col gap-2.5">
                        {accountLinks.map((item) => {
                           const isActive = pathname === item.href;
                           return (
                              <li key={item.href}>
                                 <Link
                                    href={item.href}
                                    className={`text-sm transition-all duration-200 font-medium ${isActive
                                       ? "text-[#0f4c51] font-semibold"
                                       : "text-gray-600 hover:text-[#0f4c51] hover:font-semibold"
                                       }`}
                                 >
                                    {item.label}
                                 </Link>
                              </li>
                           );
                        })}
                     </ul>
                  </div>

                  {/* Support */}
                  <div>
                     <h4 className="text-sm font-semibold text-slate-900 mb-4">{t("support")}</h4>
                     <ul className="flex flex-col gap-2.5">
                        {[
                           { label: t("careerAdvice"), href: "/cam-nang" },
                           { label: t("cvGuide"), href: "/cv-mau" },
                           { label: t("interviewTips"), href: "/cam-nang/chuan-bi-phong-van-dau-tien" },
                        ].map((item, i) => {
                           const isActive = pathname === item.href;
                           return (
                              <li key={i}>
                                 <Link
                                    href={item.href}
                                    className={`text-sm transition-all duration-200 font-medium ${isActive
                                       ? "text-[#0f4c51] font-semibold"
                                       : "text-gray-600 hover:text-[#0f4c51] hover:font-semibold"
                                       }`}
                                 >
                                    {item.label}
                                 </Link>
                              </li>
                           );
                        })}
                     </ul>
                  </div>
               </div>

               {/* Divider */}
               <div className="border-t border-gray-200 mt-8 pt-6">
                  <p className="text-xs text-gray-600 text-center">
                     © 2026 JobPilot. All rights reserved.
                  </p>
               </div>
            </div>
         </div>
      </footer>
   );
}
