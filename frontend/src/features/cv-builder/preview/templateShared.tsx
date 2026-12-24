import type { ReactNode } from "react";
import type { Attachment, CvData, Education, Experience, Project } from "../CvContext";
import type { SheetText } from "./sheetText";

export type TemplateProps = { cvData: CvData; text: SheetText };

/** Một màu duy nhất cho mọi mẫu: màu nhấn người dùng chọn, mặc định gần đen. */
export const DEFAULT_CV_COLOR = "#111827";
export const accentOf = (cvData: CvData) => cvData.color || DEFAULT_CV_COLOR;

export const dateRange = (start?: string, end?: string) =>
   start || end ? `${start || ""}${end ? ` – ${end}` : ""}` : "";

export const hasAnySection = (cvData: CvData) =>
   cvData.skills.length > 0 || cvData.experiences.length > 0 || cvData.educations.length > 0
   || cvData.projects.length > 0 || (cvData.attachments?.length ?? 0) > 0;

/** Liên hệ dạng chuỗi ngắn: email, điện thoại, nơi ở, mạng xã hội. */
export function contactItems(cvData: CvData): ReactNode[] {
   const items: ReactNode[] = [];
   if (cvData.email) items.push(cvData.email);
   if (cvData.phone) items.push(cvData.phone);
   if (cvData.location) items.push(cvData.location);
   (cvData.socials || []).forEach((s, i) => {
      if (!s.url) return;
      items.push(
         <a key={`social-${i}`} href={s.url} target="_blank" rel="noreferrer" className="hover:underline">
            {s.platform}
         </a>,
      );
   });
   return items;
}

export function Paragraph({ children }: { children: ReactNode }) {
   return <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-slate-700">{children}</p>;
}

/** Hàng tiêu đề mục: chữ chính bên trái, mốc thời gian bên phải. */
function EntryHead({ title, subtitle, date, stacked = false }: { title: ReactNode; subtitle?: ReactNode; date?: string; stacked?: boolean }) {
   if (stacked) {
      return (
         <div>
            <p className="text-[13px] font-bold leading-snug text-slate-900">{title}</p>
            {subtitle && <p className="mt-0.5 text-[12.5px] text-slate-600">{subtitle}</p>}
            {date && <p className="mt-0.5 text-[12px] text-slate-500">{date}</p>}
         </div>
      );
   }
   return (
      <div className="flex items-start justify-between gap-4">
         <div className="min-w-0">
            <p className="text-[14px] font-bold leading-snug text-slate-900">{title}</p>
            {subtitle && <p className="mt-0.5 text-[13px] text-slate-600">{subtitle}</p>}
         </div>
         {date && <span className="shrink-0 text-[12px] text-slate-500">{date}</span>}
      </div>
   );
}

export function ExperienceList({ items, text }: { items: Experience[]; text: SheetText }) {
   return (
      <div className="flex flex-col gap-4">
         {items.map((x, i) => (
            <div key={i}>
               <EntryHead title={x.position || text.position} subtitle={x.company} date={dateRange(x.startDate, x.endDate)} />
               {x.description && <div className="mt-1.5"><Paragraph>{x.description}</Paragraph></div>}
            </div>
         ))}
      </div>
   );
}

/** `stacked`: mốc thời gian xuống dòng, dùng cho cột hẹp. */
export function EducationList({ items, text, stacked = false }: { items: Education[]; text: SheetText; stacked?: boolean }) {
   return (
      <div className="flex flex-col gap-3">
         {items.map((x, i) => (
            <EntryHead key={i} title={x.school || text.school} subtitle={x.major} date={dateRange(x.startDate, x.endDate)} stacked={stacked} />
         ))}
      </div>
   );
}

export function ProjectList({ items, text }: { items: Project[]; text: SheetText }) {
   return (
      <div className="flex flex-col gap-4">
         {items.map((x, i) => (
            <div key={i}>
               <EntryHead
                  title={x.name || text.projectName}
                  subtitle={x.technologies ? x.technologies.split(",").map((t) => t.trim()).filter(Boolean).join(" · ") : undefined}
               />
               {x.description && <div className="mt-1.5"><Paragraph>{x.description}</Paragraph></div>}
               {x.link && (
                  <a href={x.link} target="_blank" rel="noreferrer" className="mt-1 inline-block text-[12px] text-slate-600 underline">
                     {x.link}
                  </a>
               )}
            </div>
         ))}
      </div>
   );
}

export function AttachmentList({ items, text }: { items: Attachment[]; text: SheetText }) {
   return (
      <div className="flex flex-col gap-3">
         {items.map((x, i) => (
            <div key={i}>
               <EntryHead title={x.name || text.attachmentName} subtitle={x.organization} date={x.yearOrLevel} />
               {x.description && <div className="mt-1"><Paragraph>{x.description}</Paragraph></div>}
            </div>
         ))}
      </div>
   );
}

/** Kỹ năng dạng danh sách chữ thường, không nhãn màu. */
export function SkillText({ cvData, separator = " · " }: { cvData: CvData; separator?: string }) {
   return (
      <p className="text-[13px] leading-relaxed text-slate-700">
         {cvData.skills.map((s) => s.skillName).filter(Boolean).join(separator)}
      </p>
   );
}

/**
 * Danh sách mục theo thứ tự chuẩn, để mỗi mẫu chỉ lo phần trình bày tiêu đề.
 * `render(title, content)` quyết định cách vẽ một mục.
 */
export function standardSections(
   cvData: CvData,
   text: SheetText,
   opts: { skip?: Array<"summary" | "skills" | "experience" | "education" | "projects" | "attachments"> } = {},
): Array<{ key: string; title: string; content: ReactNode }> {
   const skip = new Set(opts.skip ?? []);
   const sections: Array<{ key: string; title: string; content: ReactNode }> = [];
   if (!skip.has("summary") && cvData.summary) sections.push({ key: "summary", title: text.summary, content: <Paragraph>{cvData.summary}</Paragraph> });
   if (!skip.has("experience") && cvData.experiences.length) sections.push({ key: "experience", title: text.experience, content: <ExperienceList items={cvData.experiences} text={text} /> });
   if (!skip.has("projects") && cvData.projects.length) sections.push({ key: "projects", title: text.projects, content: <ProjectList items={cvData.projects} text={text} /> });
   if (!skip.has("education") && cvData.educations.length) sections.push({ key: "education", title: text.education, content: <EducationList items={cvData.educations} text={text} /> });
   if (!skip.has("skills") && cvData.skills.length) sections.push({ key: "skills", title: text.skills, content: <SkillText cvData={cvData} /> });
   if (!skip.has("attachments") && cvData.attachments?.length) sections.push({ key: "attachments", title: text.attachments, content: <AttachmentList items={cvData.attachments} text={text} /> });
   return sections;
}
