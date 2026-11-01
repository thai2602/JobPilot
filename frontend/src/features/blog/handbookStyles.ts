import { Building2, FileText, Lightbulb, MessagesSquare, Wallet, type LucideIcon } from "lucide-react";
import type { HandbookCategory } from "./handbookArticles";

/** Màu và biểu tượng của từng chủ đề; cặp nền/chữ đều đạt tương phản 4.5:1. */
export const categoryStyles: Record<HandbookCategory, { icon: LucideIcon; tile: string; badge: string }> = {
   cv: { icon: FileText, tile: "bg-emerald-50 text-emerald-700", badge: "bg-emerald-50 text-emerald-800" },
   "phong-van": { icon: MessagesSquare, tile: "bg-sky-50 text-sky-700", badge: "bg-sky-50 text-sky-800" },
   luong: { icon: Wallet, tile: "bg-amber-50 text-amber-700", badge: "bg-amber-50 text-amber-800" },
   "chon-cong-ty": { icon: Building2, tile: "bg-violet-50 text-violet-700", badge: "bg-violet-50 text-violet-800" },
   "ky-nang": { icon: Lightbulb, tile: "bg-rose-50 text-rose-700", badge: "bg-rose-50 text-rose-800" },
};
