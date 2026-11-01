'use client';

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Calculator, BarChart3, ClipboardCheck, Search } from "lucide-react";
import SalaryCalculator from "./components/SalaryCalculator";
import SalaryMarket from "./components/SalaryMarket";
import JobsBySalary from "./components/JobsBySalary";
import OfferChecklist from "./components/OfferChecklist";
import { SALARY_RULES, formatMillions } from "./salaryCalculator";

const sections = [
   { id: "tinh-luong", label: "Tính lương Gross ⇄ Net", short: "Tính lương", icon: Calculator },
   { id: "mat-bang-luong", label: "Mặt bằng lương", short: "Mặt bằng lương", icon: BarChart3 },
   { id: "viec-theo-luong", label: "Việc theo mức lương", short: "Việc theo lương", icon: Search },
   { id: "truoc-khi-nhan-offer", label: "Trước khi nhận offer", short: "Nhận offer", icon: ClipboardCheck },
] as const;

type SectionId = (typeof sections)[number]["id"];

export default function UtilitiesPage() {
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
            <p className="text-sm font-bold uppercase tracking-wider text-emerald-700">Tiện ích</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">Hiểu rõ lương trước khi nhận việc</h1>
            <p className="mt-3 text-base leading-relaxed text-slate-700">
               Quy đổi lương gross và net theo quy định mới nhất, so với mặt bằng lương đang được đăng tuyển,
               và tìm việc đúng mức bạn mong muốn.
            </p>
         </header>

         <nav aria-label="Các tiện ích" className="sticky top-20 z-20 -mx-4 bg-white/90 px-4 py-2 backdrop-blur md:top-24 md:mx-0 md:rounded-2xl md:border md:border-slate-200 md:px-2">
            <ul className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
               {sections.map(({ id, label, short, icon: Icon }) => (
                  <li key={id} className="shrink-0">
                     <a
                        href={`#${id}`}
                        aria-current={active === id ? "true" : undefined}
                        className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-bold transition-colors ${active === id ? "bg-emerald-700 text-white" : "text-slate-700 hover:bg-slate-100"}`}
                     >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        <span className="hidden sm:inline">{label}</span>
                        <span className="sm:hidden">{short}</span>
                     </a>
                  </li>
               ))}
            </ul>
         </nav>

         <Section
            id="tinh-luong"
            title="Tính lương Gross ⇄ Net"
            description={`Theo giảm trừ gia cảnh ${formatMillions(SALARY_RULES.personalDeduction)} (người phụ thuộc ${formatMillions(SALARY_RULES.dependentDeduction)}), biểu thuế 5 bậc và mức đóng bảo hiểm áp dụng từ ${SALARY_RULES.effectiveFrom}.`}
            footnote="Kết quả mang tính tham khảo cho người lao động cư trú, hợp đồng từ 3 tháng, chưa tính phụ cấp miễn thuế và đoàn phí công đoàn."
         >
            <SalaryCalculator onGrossChange={handleGrossChange} />
         </Section>

         <Section
            id="mat-bang-luong"
            title="Mặt bằng lương trên JobPilot"
            description="Mức lương được đăng tuyển theo cấp bậc và ngành. Vạch đỏ là lương gross bạn vừa nhập ở trên."
         >
            <SalaryMarket userGross={userGross} />
         </Section>

         <Section
            id="viec-theo-luong"
            title="Việc làm theo mức lương"
            description="Những tin có khoảng lương gần mức bạn mong muốn, tin còn hạn nộp được ưu tiên."
         >
            <JobsBySalary calculatorGross={userGross} />
         </Section>

         <Section
            id="truoc-khi-nhan-offer"
            title="Trước khi nhận offer"
            description="Những câu nên hỏi nhà tuyển dụng để so sánh các lời mời làm việc một cách đầy đủ."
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
