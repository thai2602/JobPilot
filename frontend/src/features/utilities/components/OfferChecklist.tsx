import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";

const STORAGE_KEY = "jobpilot.offerChecklist";

/** Những điều nên hỏi rõ trước khi nhận offer: gợi ý chung, không gắn với công ty nào. */
const groups = [
   {
      title: "Lương và thưởng",
      items: [
         { id: "gross-net", text: "Mức lương trong hợp đồng là gross hay net?" },
         { id: "probation", text: "Lương thử việc bằng bao nhiêu phần trăm lương chính thức, thử việc bao lâu?" },
         { id: "bonus", text: "Có lương tháng 13, thưởng hiệu suất không, tính theo công thức nào?" },
         { id: "review", text: "Bao lâu xét tăng lương một lần, dựa trên tiêu chí gì?" },
      ],
   },
   {
      title: "Bảo hiểm và phụ cấp",
      items: [
         { id: "insurance-basis", text: "Công ty đóng BHXH trên toàn bộ lương hay mức tối thiểu?" },
         { id: "health", text: "Có bảo hiểm sức khoẻ bổ sung cho bạn hoặc người thân không?" },
         { id: "allowance", text: "Phụ cấp ăn trưa, đi lại, điện thoại có tính vào lương đóng bảo hiểm không?" },
      ],
   },
   {
      title: "Thời gian làm việc",
      items: [
         { id: "hours", text: "Giờ làm, làm thứ Bảy, chính sách làm thêm giờ được trả thế nào?" },
         { id: "remote", text: "Có được làm từ xa hoặc linh hoạt giờ giấc không?" },
         { id: "leave", text: "Bao nhiêu ngày phép năm, phép chưa dùng có được cộng dồn không?" },
      ],
   },
   {
      title: "Công việc và phát triển",
      items: [
         { id: "scope", text: "Ba tháng đầu cần đạt được gì, ai đánh giá kết quả?" },
         { id: "team", text: "Bạn báo cáo cho ai, đội có bao nhiêu người?" },
         { id: "training", text: "Có ngân sách đào tạo, chứng chỉ hay lộ trình thăng tiến rõ ràng không?" },
      ],
   },
];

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
               Đã hỏi <strong className="text-slate-900">{checked.length}/{totalItems}</strong> câu. Đánh dấu được lưu trên trình duyệt này.
            </p>
            {checked.length > 0 && (
               <button
                  type="button"
                  onClick={() => update([])}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
               >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Làm lại
               </button>
            )}
         </div>
         <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${(checked.length / totalItems) * 100}%` }} />
         </div>

         <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
            {groups.map((group) => (
               <fieldset key={group.title}>
                  <legend className="text-[13px] font-extrabold uppercase tracking-wider text-slate-600">{group.title}</legend>
                  <ul className="mt-2.5 space-y-1">
                     {group.items.map((item) => {
                        const done = checked.includes(item.id);
                        return (
                           <li key={item.id}>
                              <label className="flex cursor-pointer items-start gap-3 rounded-xl px-2 py-2 hover:bg-slate-50">
                                 <input
                                    type="checkbox"
                                    checked={done}
                                    onChange={() => toggle(item.id)}
                                    className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-700"
                                 />
                                 <span className={`text-sm leading-relaxed ${done ? "text-slate-500 line-through" : "text-slate-800"}`}>{item.text}</span>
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
