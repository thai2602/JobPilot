'use client';

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useJobText } from "../../i18n/useJobText";
import { Calculator, BarChart3, ClipboardCheck, Search } from "lucide-react";
import SalaryCalculator from "./components/SalaryCalculator";
import SalaryMarket from "./components/SalaryMarket";
import JobsBySalary from "./components/JobsBySalary";
import OfferChecklist from "./components/OfferChecklist";
import { SALARY_RULES } from "./salaryCalculator";

const sections = [
   { id: "tinh-luong", key: "calculator", icon: Calculator },
   { id: "mat-bang-luong", key: "market", icon: BarChart3 },
   { id: "viec-theo-luong", key: "bySalary", icon: Search },
   { id: "truoc-khi-nhan-offer", key: "checklist", icon: ClipboardCheck },
] as const;

type SectionId = (typeof sections)[number]["id"];

export default function UtilitiesPage() {
   const t = useTranslations("tools.page");
   const sectionText = useTranslations("tools.sections");
   const text = useJobText();
   const [userGross, setUserGross] = useState(0);
   const [active, setActive] = useState<SectionId>(sections[0].id);
   const handleGrossChange = useCallback((gross: number) => setUserGross(gross), []);

   // Đánh dấu mục đang xem khi cuộn
   useEffect(() => {
      const observer = new IntersectionObserver(
         (entries) => {
            const visible = entries.filter((entry) => entry.isIntersecting)
               .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
            if (visible) setActive(visible.target.id as SectionId);
         },
         { rootMargin: "-30% 0px -60% 0px" },
      );
      sections.forEach(({ id }) => {
         const element = document.getElementById(id);
         if (element) observer.observe(element);
      });
      return () => observer.disconnect();
   }, []);

   return (
      <div className="space-y-8 pb-16">
         <header className="max-w-3xl">
            <p className="text-sm font-bold uppercase tracking-wider text-emerald-700">{t("eyebrow")}</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">{t("title")}</h1>
            <p className="mt-3 text-base leading-relaxed text-slate-700">
               {t("lead")}
            </p>
         </header>

         <nav aria-label={t("nav")} className="sticky top-20 z-20 -mx-4 bg-white/90 px-4 py-2 backdrop-blur md:top-24 md:mx-0 md:rounded-2xl md:border md:border-slate-200 md:px-2">
            <ul className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
               {sections.map(({ id, key, icon: Icon }) => (
                  <li key={id} className="shrink-0">
                     <a
                        href={`#${id}`}
                        aria-current={active === id ? "true" : undefined}
                        className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-bold transition-colors ${active === id ? "bg-emerald-700 text-white" : "text-slate-700 hover:bg-slate-100"}`}
                     >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        <span className="hidden sm:inline">{sectionText(`${key}.label`)}</span>
                        <span className="sm:hidden">{sectionText(`${key}.short`)}</span>
                     </a>
                  </li>
               ))}
            </ul>
         </nav>

         <Section
            id="tinh-luong"
            title={sectionText("calculator.title")}
            description={sectionText("calculator.description", {
               personal: text.millions(SALARY_RULES.personalDeduction),
               dependent: text.millions(SALARY_RULES.dependentDeduction),
               date: SALARY_RULES.effectiveFrom,
            })}
            footnote={sectionText("calculator.footnote")}
         >
            <SalaryCalculator onGrossChange={handleGrossChange} />
         </Section>

         <Section
            id="mat-bang-luong"
            title={sectionText("market.title")}
            description={sectionText("market.description")}
         >
            <SalaryMarket userGross={userGross} />
         </Section>

         <Section
            id="viec-theo-luong"
            title={sectionText("bySalary.title")}
            description={sectionText("bySalary.description")}
         >
            <JobsBySalary calculatorGross={userGross} />
         </Section>

         <Section
            id="truoc-khi-nhan-offer"
            title={sectionText("checklist.title")}
            description={sectionText("checklist.description")}
         >
            <OfferChecklist />
         </Section>
      </div>
   );
}

function Section({ id, title, description, footnote, children }: {
   id: string;
   title: string;
   description: string;
   footnote?: string;
   children: ReactNode;
}) {
   return (
      <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-40 space-y-4">
         <div>
            <h2 id={`${id}-title`} className="text-2xl font-black tracking-tight text-slate-900">{title}</h2>
            <p className="mt-1.5 max-w-3xl text-[15px] leading-relaxed text-slate-700">{description}</p>
         </div>
         {children}
         {footnote && <p className="text-[13px] text-slate-600">{footnote}</p>}
      </section>
   );
}
