import { FileText } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { CvData } from "../CvContext";
import ClassicTemplate from "./ClassicTemplate";
import CreativeTemplate from "./CreativeTemplate";
import ExecutiveTemplate from "./ExecutiveTemplate";
import TechProTemplate from "./TechProTemplate";
import { SHEET_TEXT, toCvLanguage } from "./sheetText";
import { hasAnySection, type TemplateProps } from "./templateShared";

const templates: Record<string, (props: TemplateProps) => JSX.Element> = {
  "chuan": ClassicTemplate,
  "cong-nghe": TechProTemplate,
  "sang-tao": CreativeTemplate,
  "quan-ly": ExecutiveTemplate,
};

/** Bản xem trước CV theo mẫu đang chọn; CV trống thì hiện hướng dẫn. */
export default function CvPreview({ cvData }: { cvData: CvData }) {
  const t = useTranslations("cvPreview");
  const locale = useLocale();
  const language = cvData.language ?? toCvLanguage(locale);
  const hasSections = hasAnySection(cvData);

  if (!hasSections && !cvData.fullName && !cvData.jobTitle && !cvData.summary) {
    return (
      <div className="flex flex-col items-center justify-center py-32 opacity-40">
        <FileText className="w-20 h-20 mb-5 text-slate-500" />
        <p className="text-slate-500 text-[14px] font-semibold text-center leading-relaxed">
          {t("emptyTitle")}<br />{t("emptyHint")}
        </p>
      </div>
    );
  }

  const Template = templates[cvData.template || "chuan"];
  return Template ? <div lang={language}><Template cvData={cvData} text={SHEET_TEXT[language]} /></div> : null;
}
