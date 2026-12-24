import type React from "react";
import { useTranslations } from "next-intl";
import { useCvContext, type CvData } from "../CvContext";
import { getCompletion } from "./cvEditorData";
import { AutoGrowTextarea, Field, FormSection, ItemList, bareInputCls, bareSelectCls, inputCls, useCvList } from "./formParts";

export type SectionId = "info" | "skills" | "experiences" | "educations" | "projects" | "attachments" | "socials";

type SectionProps = { open: boolean; onToggle: () => void };

const grid = "grid grid-cols-1 gap-3 sm:grid-cols-2";
const SKILL_LEVELS = ["Beginner", "Intermediate", "Advanced", "Expert"] as const;
const ATTACHMENT_TYPES = ["CERTIFICATE", "AWARD", "SCHOLARSHIP", "OTHER"] as const;

function PersonalInfoSection(section: SectionProps) {
  const t = useTranslations("cvEditor.form.info");
  const { cvData, setCvData } = useCvContext();
  const set = (field: keyof CvData) =>
    (e: React.ChangeEvent<HTMLInputElement>) => setCvData((p) => ({ ...p, [field]: e.target.value }));

  return (
    <FormSection id="info" title={t("title")} {...section}>
      <div className={grid}>
        <Field label={t("fullName")} className="sm:col-span-2">
          <input className={inputCls} type="text" placeholder={t("fullNamePlaceholder")} value={cvData.fullName} onChange={set("fullName")} />
        </Field>
        <Field label={t("jobTitle")} className="sm:col-span-2">
          <input className={inputCls} type="text" placeholder="Frontend Developer" value={cvData.jobTitle} onChange={set("jobTitle")} />
        </Field>
        <Field label={t("email")}>
          <input className={inputCls} type="email" placeholder="example@email.com" value={cvData.email} onChange={set("email")} />
        </Field>
        <Field label={t("phone")}>
          <input className={inputCls} type="tel" placeholder="0901 234 567" value={cvData.phone} onChange={set("phone")} />
        </Field>
        <Field label={t("location")} className="sm:col-span-2">
          <input className={inputCls} type="text" placeholder={t("locationPlaceholder")} value={cvData.location} onChange={set("location")} />
        </Field>
        <Field label={t("summary")} className="sm:col-span-2">
          <AutoGrowTextarea
            className="min-h-[96px]"
            rows={3}
            placeholder={t("summaryPlaceholder")}
            value={cvData.summary}
            onValueChange={(summary) => setCvData((p) => ({ ...p, summary }))}
          />
        </Field>
      </div>
    </FormSection>
  );
}

function SkillsSection(section: SectionProps) {
  const t = useTranslations("cvEditor.form.skills");
  const { items, add, update, remove } = useCvList("skills", () => ({ skillName: "", level: "Intermediate" }));
  return (
    <FormSection id="skills" title={t("title")} count={items.length} {...section}>
      <ItemList
        columns
        itemName={t("item")} addLabel={t("add")} emptyText={t("empty")}
        items={items} onAdd={add} onRemove={remove}
        renderItem={(s, i) => (
          <>
            <input className={bareInputCls} aria-label={t("nameLabel", { index: i + 1 })} placeholder={t("namePlaceholder")} value={s.skillName}
              onChange={(e) => update(i, "skillName", e.target.value)} />
            <select className={bareSelectCls} aria-label={t("levelLabel", { index: i + 1 })} value={s.level} onChange={(e) => update(i, "level", e.target.value)}>
              {SKILL_LEVELS.map((level) => <option key={level} value={level}>{t(`level.${level}`)}</option>)}
            </select>
          </>
        )}
      />
    </FormSection>
  );
}

function ExperienceSection(section: SectionProps) {
  const t = useTranslations("cvEditor.form.experience");
  const { items, add, update, remove } = useCvList("experiences", () => ({ company: "", position: "", startDate: "", endDate: "", description: "" }));
  return (
    <FormSection id="experiences" title={t("title")} count={items.length} {...section}>
      <ItemList
        itemName={t("item")} addLabel={t("add")} emptyText={t("empty")}
        items={items} onAdd={add} onRemove={remove}
        renderItem={(x, i) => (
          <div className={grid}>
            <Field label={t("company")}><input className={inputCls} placeholder={t("companyPlaceholder")} value={x.company} onChange={(e) => update(i, "company", e.target.value)} /></Field>
            <Field label={t("position")}><input className={inputCls} placeholder={t("positionPlaceholder")} value={x.position} onChange={(e) => update(i, "position", e.target.value)} /></Field>
            <Field label={t("start")}><input className={inputCls} placeholder={t("startPlaceholder")} value={x.startDate} onChange={(e) => update(i, "startDate", e.target.value)} /></Field>
            <Field label={t("end")}><input className={inputCls} placeholder={t("endPlaceholder")} value={x.endDate} onChange={(e) => update(i, "endDate", e.target.value)} /></Field>
            <Field label={t("description")} className="sm:col-span-2">
              <AutoGrowTextarea className="min-h-[88px]" rows={2} placeholder={t("descriptionPlaceholder")}
                value={x.description} onValueChange={(v) => update(i, "description", v)} />
            </Field>
          </div>
        )}
      />
    </FormSection>
  );
}

function EducationSection(section: SectionProps) {
  const t = useTranslations("cvEditor.form.education");
  const { items, add, update, remove } = useCvList("educations", () => ({ school: "", major: "", startDate: "", endDate: "" }));
  return (
    <FormSection id="educations" title={t("title")} count={items.length} {...section}>
      <ItemList
        itemName={t("item")} addLabel={t("add")} emptyText={t("empty")}
        items={items} onAdd={add} onRemove={remove}
        renderItem={(x, i) => (
          <div className={grid}>
            <Field label={t("school")}><input className={inputCls} placeholder={t("schoolPlaceholder")} value={x.school} onChange={(e) => update(i, "school", e.target.value)} /></Field>
            <Field label={t("major")}><input className={inputCls} placeholder={t("majorPlaceholder")} value={x.major} onChange={(e) => update(i, "major", e.target.value)} /></Field>
            <Field label={t("start")}><input className={inputCls} placeholder={t("startPlaceholder")} value={x.startDate} onChange={(e) => update(i, "startDate", e.target.value)} /></Field>
            <Field label={t("end")}><input className={inputCls} placeholder={t("endPlaceholder")} value={x.endDate} onChange={(e) => update(i, "endDate", e.target.value)} /></Field>
          </div>
        )}
      />
    </FormSection>
  );
}

function ProjectsSection(section: SectionProps) {
  const t = useTranslations("cvEditor.form.projects");
  const { items, add, update, remove } = useCvList("projects", () => ({ name: "", description: "", technologies: "", link: "" }));
  return (
    <FormSection id="projects" title={t("title")} count={items.length} {...section}>
      <ItemList
        itemName={t("item")} addLabel={t("add")} emptyText={t("empty")}
        items={items} onAdd={add} onRemove={remove}
        renderItem={(x, i) => (
          <div className={grid}>
            <Field label={t("name")}><input className={inputCls} placeholder={t("name")} value={x.name} onChange={(e) => update(i, "name", e.target.value)} /></Field>
            <Field label={t("link")}><input className={inputCls} placeholder="GitHub, Live URL..." value={x.link} onChange={(e) => update(i, "link", e.target.value)} /></Field>
            <Field label={t("tech")} className="sm:col-span-2">
              <input className={inputCls} placeholder={t("techPlaceholder")} value={x.technologies} onChange={(e) => update(i, "technologies", e.target.value)} />
            </Field>
            <Field label={t("description")} className="sm:col-span-2">
              <AutoGrowTextarea className="min-h-[72px]" rows={2} placeholder={t("descriptionPlaceholder")}
                value={x.description} onValueChange={(v) => update(i, "description", v)} />
            </Field>
          </div>
        )}
      />
    </FormSection>
  );
}

function AttachmentsSection(section: SectionProps) {
  const t = useTranslations("cvEditor.form.attachments");
  const { items, add, update, remove } = useCvList("attachments", () => ({ type: "CERTIFICATE", name: "", organization: "", yearOrLevel: "", description: "" }));
  return (
    <FormSection id="attachments" title={t("title")} count={items.length} {...section}>
      <ItemList
        itemName={t("item")} addLabel={t("add")} emptyText={t("empty")}
        items={items} onAdd={add} onRemove={remove}
        renderItem={(x, i) => (
          <div className={grid}>
            <Field label={t("type")}>
              <select className={inputCls} value={x.type} onChange={(e) => update(i, "type", e.target.value)}>
                {ATTACHMENT_TYPES.map((type) => <option key={type} value={type}>{t(`types.${type}`)}</option>)}
              </select>
            </Field>
            <Field label={t("name")}><input className={inputCls} placeholder={t("namePlaceholder")} value={x.name} onChange={(e) => update(i, "name", e.target.value)} /></Field>
            <Field label={t("organization")}><input className={inputCls} placeholder={t("organizationPlaceholder")} value={x.organization} onChange={(e) => update(i, "organization", e.target.value)} /></Field>
            <Field label={t("year")}><input className={inputCls} placeholder={t("yearPlaceholder")} value={x.yearOrLevel} onChange={(e) => update(i, "yearOrLevel", e.target.value)} /></Field>
            <Field label={t("description")} className="sm:col-span-2">
              <AutoGrowTextarea className="min-h-[72px]" rows={2} placeholder={t("descriptionPlaceholder")}
                value={x.description} onValueChange={(v) => update(i, "description", v)} />
            </Field>
          </div>
        )}
      />
    </FormSection>
  );
}

function SocialsSection(section: SectionProps) {
  const t = useTranslations("cvEditor.form.socials");
  const { items, add, update, remove } = useCvList("socials", () => ({ platform: "LinkedIn", url: "" }));
  return (
    <FormSection id="socials" title={t("title")} count={items.length} {...section}>
      <ItemList
        inline
        itemName={t("item")} addLabel={t("add")} emptyText={t("empty")}
        items={items} onAdd={add} onRemove={remove}
        renderItem={(x, i) => (
          <>
            <select className={`${inputCls} !w-36 shrink-0`} aria-label={t("platformLabel", { index: i + 1 })} value={x.platform} onChange={(e) => update(i, "platform", e.target.value)}>
              <option value="LinkedIn">LinkedIn</option>
              <option value="GitHub">GitHub</option>
              <option value="Portfolio">Portfolio</option>
              <option value="Facebook">Facebook</option>
              <option value="Twitter">Twitter</option>
              <option value="Other">{t("other")}</option>
            </select>
            <input className={inputCls} aria-label={t("urlLabel", { index: i + 1 })} placeholder="https://..." value={x.url} onChange={(e) => update(i, "url", e.target.value)} />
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
  const t = useTranslations("cvEditor.form");

  return (
    <form onSubmit={onSubmit} className="pb-2">
      <div className="flex items-center gap-3 pt-4 text-[12.5px] font-medium text-slate-500">
        <div role="progressbar" aria-label={t("progressLabel")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-1 flex-1 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full bg-[#0f4c51] transition-[width] duration-300" style={{ width: `${percent}%` }} />
        </div>
        {t("sectionCount", { count, total })}
      </div>

      {SECTIONS.map(([id, Section]) => (
        <Section key={id} open={openSections.includes(id)} onToggle={() => onToggleSection(id)} />
      ))}
    </form>
  );
}
