import { accentOf, contactItems, standardSections, type TemplateProps } from "./templateShared";

/** Mẫu "chuan": một cột truyền thống, tiêu đề mục có gạch chân. */
export default function ClassicTemplate({ cvData, text }: TemplateProps) {
   const accent = accentOf(cvData);
   const contacts = contactItems(cvData);

   return (
      <div className="bg-white px-10 py-10 text-left text-slate-800">
         <header className="border-b-2 pb-5" style={{ borderColor: accent }}>
            <p className="text-[28px] font-bold leading-tight text-slate-900">{cvData.fullName || text.fullName}</p>
            <p className="mt-1 text-[15px] text-slate-600">{cvData.jobTitle || text.jobTitle}</p>
            {contacts.length > 0 && (
               <p className="mt-3 flex flex-wrap gap-x-2 text-[12.5px] text-slate-600">
                  {contacts.map((item, i) => (
                     <span key={i}>{i > 0 && <span className="mr-2 text-slate-300">|</span>}{item}</span>
                  ))}
               </p>
            )}
         </header>

         <div className="mt-6 flex flex-col gap-6">
            {standardSections(cvData, text).map((section) => (
               <section key={section.key}>
                  <h3
                     className="mb-3 border-b border-slate-200 pb-1 text-[12px] font-bold uppercase tracking-[0.12em]"
                     style={{ color: accent }}
                  >
                     {section.title}
                  </h3>
                  {section.content}
               </section>
            ))}
         </div>
      </div>
   );
}
