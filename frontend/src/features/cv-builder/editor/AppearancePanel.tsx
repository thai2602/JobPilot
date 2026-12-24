import { Check } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCvContext } from "../CvContext";
import { toCvLanguage } from "../preview/sheetText";
import { ACCENT_COLORS, TEMPLATE_OPTIONS } from "./cvEditorData";

const CV_LANGUAGES = [
  { id: "vi", name: "Tiếng Việt" },
  { id: "en", name: "English" },
] as const;

/** Chọn mẫu, màu và ngôn ngữ tiêu đề cho tờ CV. */
export default function AppearancePanel() {
  const t = useTranslations("cvEditor.appearance");
  const options = useTranslations("cvOptions");
  const locale = useLocale();
  const { cvData, setCvData } = useCvContext();
  const activeTemplate = cvData.template || "chuan";
  const activeLanguage = cvData.language ?? toCvLanguage(locale);
  // CV đã lưu với màu ngoài bảng vẫn thấy được màu đang dùng
  const colors: Array<{ hex: string; name: string }> = ACCENT_COLORS.map(({ hex, key }) => ({ hex, name: options(`color.${key}`) }));
  if (!colors.some((c) => c.hex === cvData.color)) colors.push({ hex: cvData.color, name: t("currentColor") });

  return (
    <div className="py-5">
      <h2 className="mb-3 text-[15px] font-bold text-slate-900">{t("template")}</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t("chooseTemplate")}>
        {TEMPLATE_OPTIONS.map(({ id }) => {
          const active = activeTemplate === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setCvData((p) => ({ ...p, template: id }))}
              className={`cursor-pointer rounded-xl border p-4 text-left transition-colors ${active ? "border-slate-900 ring-1 ring-slate-900" : "border-slate-200 hover:border-slate-400"}`}
            >
              <span className="flex items-center justify-between gap-2 text-[14px] font-bold text-slate-900">
                {options(`template.${id}.name`)}
                {active && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
              </span>
              <span className="mt-1 block text-[12.5px] leading-relaxed text-slate-500">{options(`template.${id}.desc`)}</span>
            </button>
          );
        })}
      </div>

      <h2 className="mb-3 mt-6 text-[15px] font-bold text-slate-900">{t("accent")}</h2>
      <div className="flex flex-wrap gap-3" role="group" aria-label={t("chooseAccent")}>
        {colors.map((c) => {
          const active = cvData.color === c.hex;
          return (
            <button
              key={c.hex}
              type="button"
              aria-label={t("colorLabel", { name: c.name })}
              aria-pressed={active}
              title={c.name}
              onClick={() => setCvData((p) => ({ ...p, color: c.hex }))}
              className={`grid h-8 w-8 cursor-pointer place-items-center rounded-full text-white ${active ? "ring-2 ring-slate-900 ring-offset-2" : ""}`}
              style={{ backgroundColor: c.hex }}
            >
              {active && <Check className="h-4 w-4" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      <h2 className="mb-1 mt-6 text-[15px] font-bold text-slate-900">{t("language")}</h2>
      <p className="mb-3 text-[12.5px] leading-relaxed text-slate-500">{t("languageHint")}</p>
      <div className="inline-flex gap-2" role="radiogroup" aria-label={t("language")}>
        {CV_LANGUAGES.map(({ id, name }) => {
          const active = activeLanguage === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              lang={id}
              onClick={() => setCvData((p) => ({ ...p, language: id }))}
              className={`cursor-pointer rounded-xl border px-4 py-2 text-[13.5px] font-bold text-slate-900 transition-colors ${active ? "border-slate-900 ring-1 ring-slate-900" : "border-slate-200 hover:border-slate-400"}`}
            >
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
