import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";

const STORAGE_KEY = "jobpilot.offerChecklist";

/** Những điều nên hỏi rõ trước khi nhận offer: gợi ý chung, không gắn với công ty nào. */
const groups = [
   { id: "pay", items: ["gross-net", "probation", "bonus", "review"] },
   { id: "benefits", items: ["insurance-basis", "health", "allowance"] },
   { id: "hours", items: ["hours", "remote", "leave"] },
   { id: "growth", items: ["scope", "team", "training"] },
] as const;

const totalItems = groups.reduce((sum, group) => sum + group.items.length, 0);

const readChecked = (): string[] => {
   try {
      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
      return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === "string") : [];
   } catch {
      return [];
   }
};

export default function OfferChecklist() {
   const t = useTranslations("tools.checklist");
   const [checked, setChecked] = useState<string[]>([]);

   // Đọc sau khi mount để HTML phía server và client khớp nhau
   useEffect(() => setChecked(readChecked()), []);

   const update = (next: string[]) => {
      setChecked(next);
      try {
         window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
         // Trình duyệt chặn lưu trữ: danh sách vẫn dùng được trong phiên này
      }
   };

   const toggle = (id: string) => update(checked.includes(id) ? checked.filter((item) => item !== id) : [...checked, id]);

   return (
      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
         <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-700">
               {t.rich("progress", {
                  done: checked.length,
                  total: totalItems,
                  strong: (chunks) => <strong className="text-slate-900">{chunks}</strong>,
               })}
            </p>
            {checked.length > 0 && (
               <button
                  type="button"
                  onClick={() => update([])}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
               >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> {t("reset")}
               </button>
            )}
         </div>
         <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${(checked.length / totalItems) * 100}%` }} />
         </div>

         <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
            {groups.map((group) => (
               <fieldset key={group.id}>
                  <legend className="text-[13px] font-extrabold uppercase tracking-wider text-slate-600">{t(`groups.${group.id}`)}</legend>
                  <ul className="mt-2.5 space-y-1">
                     {group.items.map((id) => {
                        const done = checked.includes(id);
                        return (
                           <li key={id}>
                              <label className="flex cursor-pointer items-start gap-3 rounded-xl px-2 py-2 hover:bg-slate-50">
                                 <input
                                    type="checkbox"
                                    checked={done}
                                    onChange={() => toggle(id)}
                                    className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-700"
                                 />
                                 <span className={`text-sm leading-relaxed ${done ? "text-slate-500 line-through" : "text-slate-800"}`}>{t(`items.${id}`)}</span>
                              </label>
                           </li>
                        );
                     })}
                  </ul>
               </fieldset>
            ))}
         </div>
      </div>
   );
}
