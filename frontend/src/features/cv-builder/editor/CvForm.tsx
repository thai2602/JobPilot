import type React from "react";
import { useCvContext, type CvData } from "../CvContext";
import { getCompletion } from "./cvEditorData";
import { AutoGrowTextarea, Field, FormSection, ItemList, bareInputCls, bareSelectCls, inputCls, useCvList } from "./formParts";

export type SectionId = "info" | "skills" | "experiences" | "educations" | "projects" | "attachments" | "socials";

type SectionProps = { open: boolean; onToggle: () => void };

const grid = "grid grid-cols-1 gap-3 sm:grid-cols-2";

function PersonalInfoSection(section: SectionProps) {
  const { cvData, setCvData } = useCvContext();
  const set = (field: keyof CvData) =>
    (e: React.ChangeEvent<HTMLInputElement>) => setCvData((p) => ({ ...p, [field]: e.target.value }));

  return (
    <FormSection id="info" title="Thông tin cá nhân" {...section}>
      <div className={grid}>
        <Field label="Họ và tên" className="sm:col-span-2">
          <input className={inputCls} type="text" placeholder="Nguyễn Văn A" value={cvData.fullName} onChange={set("fullName")} />
        </Field>
        <Field label="Vị trí / Nghề nghiệp" className="sm:col-span-2">
          <input className={inputCls} type="text" placeholder="Frontend Developer" value={cvData.jobTitle} onChange={set("jobTitle")} />
        </Field>
        <Field label="Email">
          <input className={inputCls} type="email" placeholder="example@email.com" value={cvData.email} onChange={set("email")} />
        </Field>
        <Field label="Điện thoại">
          <input className={inputCls} type="tel" placeholder="0901 234 567" value={cvData.phone} onChange={set("phone")} />
        </Field>
        <Field label="Địa chỉ" className="sm:col-span-2">
          <input className={inputCls} type="text" placeholder="Hà Nội, Việt Nam" value={cvData.location} onChange={set("location")} />
        </Field>
        <Field label="Tóm tắt bản thân" className="sm:col-span-2">
          <AutoGrowTextarea
            className="min-h-[96px]"
            rows={3}
            placeholder="Mô tả ngắn về bản thân, mục tiêu nghề nghiệp..."
            value={cvData.summary}
            onValueChange={(summary) => setCvData((p) => ({ ...p, summary }))}
          />
        </Field>
      </div>
    </FormSection>
  );
}

function SkillsSection(section: SectionProps) {
  const { items, add, update, remove } = useCvList("skills", () => ({ skillName: "", level: "Intermediate" }));
  return (
    <FormSection id="skills" title="Kỹ năng" count={items.length} {...section}>
      <ItemList
        columns
        itemName="Kỹ năng" addLabel="Thêm kỹ năng" emptyText="Chưa có kỹ năng nào."
        items={items} onAdd={add} onRemove={remove}
        renderItem={(s, i) => (
          <>
            <input className={bareInputCls} aria-label={`Tên kỹ năng ${i + 1}`} placeholder="VD: React, Java..." value={s.skillName}
              onChange={(e) => update(i, "skillName", e.target.value)} />
            <select className={bareSelectCls} aria-label={`Trình độ kỹ năng ${i + 1}`} value={s.level} onChange={(e) => update(i, "level", e.target.value)}>
              <option value="Beginner">Mới học</option>
              <option value="Intermediate">Khá</option>
              <option value="Advanced">Tốt</option>
              <option value="Expert">Chuyên gia</option>
            </select>
          </>
        )}
      />
    </FormSection>
  );
}

function ExperienceSection(section: SectionProps) {
  const { items, add, update, remove } = useCvList("experiences", () => ({ company: "", position: "", startDate: "", endDate: "", description: "" }));
  return (
    <FormSection id="experiences" title="Kinh nghiệm làm việc" count={items.length} {...section}>
      <ItemList
        itemName="Kinh nghiệm" addLabel="Thêm kinh nghiệm" emptyText="Chưa có kinh nghiệm làm việc nào."
        items={items} onAdd={add} onRemove={remove}
        renderItem={(x, i) => (
          <div className={grid}>
            <Field label="Tên công ty"><input className={inputCls} placeholder="VD: FPT Software" value={x.company} onChange={(e) => update(i, "company", e.target.value)} /></Field>
            <Field label="Vị trí"><input className={inputCls} placeholder="VD: Software Engineer" value={x.position} onChange={(e) => update(i, "position", e.target.value)} /></Field>
            <Field label="Bắt đầu"><input className={inputCls} placeholder="VD: 06/2022" value={x.startDate} onChange={(e) => update(i, "startDate", e.target.value)} /></Field>
            <Field label="Kết thúc"><input className={inputCls} placeholder="VD: Hiện tại" value={x.endDate} onChange={(e) => update(i, "endDate", e.target.value)} /></Field>
            <Field label="Mô tả công việc" className="sm:col-span-2">
              <AutoGrowTextarea className="min-h-[88px]" rows={2} placeholder="Công việc đã làm và kết quả đạt được..."
                value={x.description} onValueChange={(v) => update(i, "description", v)} />
            </Field>
          </div>
        )}
      />
    </FormSection>
  );
}

function EducationSection(section: SectionProps) {
  const { items, add, update, remove } = useCvList("educations", () => ({ school: "", major: "", startDate: "", endDate: "" }));
  return (
    <FormSection id="educations" title="Học vấn" count={items.length} {...section}>
      <ItemList
        itemName="Học vấn" addLabel="Thêm học vấn" emptyText="Chưa có thông tin học vấn."
        items={items} onAdd={add} onRemove={remove}
        renderItem={(x, i) => (
          <div className={grid}>
            <Field label="Tên trường"><input className={inputCls} placeholder="VD: ĐH Công nghệ Thông tin" value={x.school} onChange={(e) => update(i, "school", e.target.value)} /></Field>
            <Field label="Chuyên ngành"><input className={inputCls} placeholder="VD: Khoa học máy tính" value={x.major} onChange={(e) => update(i, "major", e.target.value)} /></Field>
            <Field label="Bắt đầu"><input className={inputCls} placeholder="Năm bắt đầu" value={x.startDate} onChange={(e) => update(i, "startDate", e.target.value)} /></Field>
            <Field label="Kết thúc"><input className={inputCls} placeholder="Năm tốt nghiệp" value={x.endDate} onChange={(e) => update(i, "endDate", e.target.value)} /></Field>
          </div>
        )}
      />
    </FormSection>
  );
}

function ProjectsSection(section: SectionProps) {
  const { items, add, update, remove } = useCvList("projects", () => ({ name: "", description: "", technologies: "", link: "" }));
  return (
    <FormSection id="projects" title="Dự án cá nhân" count={items.length} {...section}>
      <ItemList
        itemName="Dự án" addLabel="Thêm dự án" emptyText="Chưa có dự án nào."
        items={items} onAdd={add} onRemove={remove}
        renderItem={(x, i) => (
          <div className={grid}>
            <Field label="Tên dự án"><input className={inputCls} placeholder="Tên dự án" value={x.name} onChange={(e) => update(i, "name", e.target.value)} /></Field>
            <Field label="Link dự án"><input className={inputCls} placeholder="GitHub, Live URL..." value={x.link} onChange={(e) => update(i, "link", e.target.value)} /></Field>
            <Field label="Công nghệ sử dụng" className="sm:col-span-2">
              <input className={inputCls} placeholder="VD: React, Spring Boot, MySQL" value={x.technologies} onChange={(e) => update(i, "technologies", e.target.value)} />
            </Field>
            <Field label="Mô tả dự án" className="sm:col-span-2">
              <AutoGrowTextarea className="min-h-[72px]" rows={2} placeholder="Dự án làm gì và vai trò của bạn..."
                value={x.description} onValueChange={(v) => update(i, "description", v)} />
            </Field>
          </div>
        )}
      />
    </FormSection>
  );
}

function AttachmentsSection(section: SectionProps) {
  const { items, add, update, remove } = useCvList("attachments", () => ({ type: "CERTIFICATE", name: "", organization: "", yearOrLevel: "", description: "" }));
  return (
    <FormSection id="attachments" title="Chứng chỉ & Giải thưởng" count={items.length} {...section}>
      <ItemList
        itemName="Chứng chỉ" addLabel="Thêm chứng chỉ" emptyText="Chưa có chứng chỉ hay giải thưởng nào."
        items={items} onAdd={add} onRemove={remove}
        renderItem={(x, i) => (
          <div className={grid}>
            <Field label="Loại">
              <select className={inputCls} value={x.type} onChange={(e) => update(i, "type", e.target.value)}>
                <option value="CERTIFICATE">Chứng chỉ</option>
                <option value="AWARD">Giải thưởng</option>
                <option value="SCHOLARSHIP">Học bổng</option>
                <option value="OTHER">Khác</option>
              </select>
            </Field>
            <Field label="Tên chứng chỉ / giải thưởng"><input className={inputCls} placeholder="VD: JLPT N3, IELTS 7.5..." value={x.name} onChange={(e) => update(i, "name", e.target.value)} /></Field>
            <Field label="Tổ chức cấp"><input className={inputCls} placeholder="VD: Japan Foundation, IDP..." value={x.organization} onChange={(e) => update(i, "organization", e.target.value)} /></Field>
            <Field label="Năm / Cấp độ"><input className={inputCls} placeholder="VD: 2024, N3, 7.5..." value={x.yearOrLevel} onChange={(e) => update(i, "yearOrLevel", e.target.value)} /></Field>
            <Field label="Mô tả ngắn gọn" className="sm:col-span-2">
              <AutoGrowTextarea className="min-h-[72px]" rows={2} placeholder="Chi tiết giải thưởng hoặc chứng chỉ (nếu có)..."
                value={x.description} onValueChange={(v) => update(i, "description", v)} />
            </Field>
          </div>
        )}
      />
    </FormSection>
  );
}

function SocialsSection(section: SectionProps) {
  const { items, add, update, remove } = useCvList("socials", () => ({ platform: "LinkedIn", url: "" }));
  return (
    <FormSection id="socials" title="Mạng xã hội & Liên kết" count={items.length} {...section}>
      <ItemList
        inline
        itemName="Liên kết" addLabel="Thêm liên kết" emptyText="Chưa có liên kết nào."
        items={items} onAdd={add} onRemove={remove}
        renderItem={(x, i) => (
          <>
            <select className={`${inputCls} !w-36 shrink-0`} aria-label={`Nền tảng của liên kết ${i + 1}`} value={x.platform} onChange={(e) => update(i, "platform", e.target.value)}>
              <option value="LinkedIn">LinkedIn</option>
              <option value="GitHub">GitHub</option>
              <option value="Portfolio">Portfolio</option>
              <option value="Facebook">Facebook</option>
              <option value="Twitter">Twitter</option>
              <option value="Other">Khác</option>
            </select>
            <input className={inputCls} aria-label={`Đường dẫn của liên kết ${i + 1}`} placeholder="https://..." value={x.url} onChange={(e) => update(i, "url", e.target.value)} />
          </>
        )}
      />
    </FormSection>
  );
}

const SECTIONS: Array<[SectionId, (props: SectionProps) => JSX.Element]> = [
  ["info", PersonalInfoSection],
  ["skills", SkillsSection],
  ["experiences", ExperienceSection],
  ["educations", EducationSection],
  ["projects", ProjectsSection],
  ["attachments", AttachmentsSection],
  ["socials", SocialsSection],
];

type Props = {
  openSections: SectionId[];
  onToggleSection: (id: SectionId) => void;
  onSubmit: (e: React.FormEvent) => void;
};

export default function CvForm({ openSections, onToggleSection, onSubmit }: Props) {
  const { cvData } = useCvContext();
  const { count, total, percent } = getCompletion(cvData);

  return (
    <form onSubmit={onSubmit} className="pb-2">
      <div className="flex items-center gap-3 pt-4 text-[12.5px] font-medium text-slate-500">
        <div role="progressbar" aria-label="Tiến độ nội dung CV" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-1 flex-1 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full bg-[#0f4c51] transition-[width] duration-300" style={{ width: `${percent}%` }} />
        </div>
        {count}/{total} mục
      </div>

      {SECTIONS.map(([id, Section]) => (
        <Section key={id} open={openSections.includes(id)} onToggle={() => onToggleSection(id)} />
      ))}
    </form>
  );
}
