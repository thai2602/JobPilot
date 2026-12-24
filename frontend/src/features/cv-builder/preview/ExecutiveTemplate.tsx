import { accentOf, contactItems, standardSections, type TemplateProps } from "./templateShared";

/** Times New Roman có đủ dấu tiếng Việt; font chân mặc định (Georgia) vỡ dấu khi in hoa. */
const serif = { fontFamily: "'Times New Roman', Times, serif" };

/** Mẫu "quan-ly": căn giữa, chữ có chân, tiêu đề mục nằm giữa hai đường kẻ. */
export default function ExecutiveTemplate({ cvData, text }: TemplateProps) {
   const accent = accentOf(cvData);
   const contacts = contactItems(cvData);

   return (
      <div className="bg-white px-12 py-10 text-left text-slate-800">
         <header className="text-center">
            <p className="text-[30px] font-bold uppercase tracking-[0.06em] text-slate-900" style={serif}>{cvData.fullName || text.fullName}</p>
            <p className="mt-1 text-[15px] italic text-slate-600" style={serif}>{cvData.jobTitle || text.jobTitle}</p>
            {contacts.length > 0 && (
               <p className="mt-3 flex flex-wrap justify-center gap-x-2 text-[12.5px] text-slate-600">
                  {contacts.map((item, i) => (
                     <span key={i}>{i > 0 && <span className="mr-2 text-slate-300">•</span>}{item}</span>
                  ))}
               </p>
            )}
         </header>

         <div className="mt-7 flex flex-col gap-6">
            {standardSections(cvData, text).map((section) => (
               <section key={section.key}>
                  <div className="mb-3 flex items-center gap-3">
                     <span className="h-px flex-1" style={{ backgroundColor: accent }} />
                     <h3 className="text-[13px] font-bold uppercase tracking-[0.16em]" style={{ ...serif, color: accent }}>
                        {section.title}
                     </h3>
                     <span className="h-px flex-1" style={{ backgroundColor: accent }} />
                  </div>
                  {section.content}
               </section>
            ))}
         </div>
      </div>
   );
}
