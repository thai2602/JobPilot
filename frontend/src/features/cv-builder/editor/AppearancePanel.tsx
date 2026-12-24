import { Check } from "lucide-react";
import { useCvContext } from "../CvContext";
import { ACCENT_COLORS, TEMPLATE_OPTIONS } from "./cvEditorData";

/** Chọn mẫu và màu cho tờ CV. */
export default function AppearancePanel() {
  const { cvData, setCvData } = useCvContext();
  const activeTemplate = cvData.template || "chuan";
  // CV đã lưu với màu ngoài bảng vẫn thấy được màu đang dùng
  const colors = ACCENT_COLORS.some((c) => c.hex === cvData.color)
    ? ACCENT_COLORS
    : [...ACCENT_COLORS, { hex: cvData.color, name: "Màu hiện tại" }];

  return (
    <div className="py-5">
      <h2 className="mb-3 text-[15px] font-bold text-slate-900">Mẫu CV</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Chọn mẫu CV">
        {TEMPLATE_OPTIONS.map(({ id, name, desc }) => {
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
                {name}
                {active && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
              </span>
              <span className="mt-1 block text-[12.5px] leading-relaxed text-slate-500">{desc}</span>
            </button>
          );
        })}
      </div>

      <h2 className="mb-3 mt-6 text-[15px] font-bold text-slate-900">Màu chủ đạo của CV</h2>
      <div className="flex flex-wrap gap-3" role="group" aria-label="Chọn màu chủ đạo của CV">
        {colors.map((c) => {
          const active = cvData.color === c.hex;
          return (
            <button
              key={c.hex}
              type="button"
              aria-label={`Màu ${c.name}`}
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
    </div>
  );
}
