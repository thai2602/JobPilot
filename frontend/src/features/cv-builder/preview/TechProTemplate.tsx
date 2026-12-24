import type { ReactNode } from "react";
import { EducationList, accentOf, contactItems, standardSections, type TemplateProps } from "./templateShared";

function SideBlock({ title, accent, children }: { title: string; accent: string; children: ReactNode }) {
   return (
      <section>
         <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: accent }}>{title}</h3>
         {children}
      </section>
   );
}

/** Mẫu "cong-nghe": hai cột; cột trái gom liên hệ, kỹ năng, học vấn; cột phải cho kinh nghiệm và dự án. */
export default function TechProTemplate({ cvData, text }: TemplateProps) {
   const accent = accentOf(cvData);
   const contacts = contactItems(cvData);

   return (
      <div className="bg-white px-9 py-10 text-left text-slate-800">
         <header className="mb-7">
            <p className="text-[26px] font-bold leading-tight text-slate-900">{cvData.fullName || text.fullName}</p>
            <p className="mt-1 text-[14px] font-semibold" style={{ color: accent }}>{cvData.jobTitle || text.jobTitle}</p>
         </header>

         <div className="grid grid-cols-[200px_1fr] gap-8">
            <aside className="flex flex-col gap-6 border-r border-slate-200 pr-6">
               {contacts.length > 0 && (
                  <SideBlock title={text.contact} accent={accent}>
                     <ul className="flex flex-col gap-1.5 break-words text-[12.5px] text-slate-700">
                        {contacts.map((item, i) => <li key={i}>{item}</li>)}
                     </ul>
                  </SideBlock>
               )}
               {cvData.skills.length > 0 && (
                  <SideBlock title={text.skills} accent={accent}>
                     <ul className="flex flex-col gap-1.5 text-[12.5px]">
                        {cvData.skills.map((s, i) => (
                           <li key={i} className="text-slate-800">
                              {s.skillName}
                              {s.level && <span className="block text-[11.5px] text-slate-500">{s.level}</span>}
                           </li>
                        ))}
                     </ul>
                  </SideBlock>
               )}
               {cvData.educations.length > 0 && (
                  <SideBlock title={text.education} accent={accent}>
                     <EducationList items={cvData.educations} text={text} stacked />
                  </SideBlock>
               )}
            </aside>

            <main className="flex min-w-0 flex-col gap-6">
               {standardSections(cvData, text, { skip: ["skills", "education"] }).map((section) => (
                  <section key={section.key}>
                     <h3 className="mb-3 text-[13px] font-bold uppercase tracking-[0.1em] text-slate-900">
                        <span className="mr-2 inline-block h-3 w-1 align-[-1px]" style={{ backgroundColor: accent }} />
                        {section.title}
                     </h3>
                     {section.content}
                  </section>
               ))}
            </main>
         </div>
      </div>
   );
}
