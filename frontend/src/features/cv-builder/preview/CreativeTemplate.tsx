import { accentOf, contactItems, standardSections, type TemplateProps } from "./templateShared";

/** Mẫu "sang-tao": tiêu đề mục đặt ở cột lề trái, nội dung bên phải, dễ quét nhanh. */
export default function CreativeTemplate({ cvData, text }: TemplateProps) {
   const accent = accentOf(cvData);
   const contacts = contactItems(cvData);

   return (
      <div className="bg-white px-10 py-10 text-left text-slate-800">
         <header className="grid grid-cols-[140px_1fr] gap-6 pb-6">
            <div className="h-1 w-10 self-center" style={{ backgroundColor: accent }} aria-hidden="true" />
            <div>
               <p className="text-[30px] font-light leading-tight text-slate-900">{cvData.fullName || text.fullName}</p>
               <p className="mt-1 text-[14px] font-semibold uppercase tracking-[0.12em] text-slate-500">{cvData.jobTitle || text.jobTitle}</p>
            </div>
         </header>

         <div className="flex flex-col">
            {contacts.length > 0 && (
               <section className="grid grid-cols-[140px_1fr] gap-6 border-t border-slate-200 py-4">
                  <h3 className="text-[12px] font-bold uppercase tracking-[0.1em]" style={{ color: accent }}>{text.contact}</h3>
                  <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-[12.5px] text-slate-700">
                     {contacts.map((item, i) => <li key={i} className="truncate">{item}</li>)}
                  </ul>
               </section>
            )}
            {standardSections(cvData, text).map((section) => (
               <section key={section.key} className="grid grid-cols-[140px_1fr] gap-6 border-t border-slate-200 py-4">
                  <h3 className="text-[12px] font-bold uppercase tracking-[0.1em]" style={{ color: accent }}>{section.title}</h3>
                  <div className="min-w-0">{section.content}</div>
               </section>
            ))}
         </div>
      </div>
   );
}
