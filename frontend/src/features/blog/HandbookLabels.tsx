import { useTranslations } from "next-intl";
import { readingMinutes, type HandbookArticle, type HandbookCategory } from "./handbookArticles";

/** Chấm màu là dấu hiệu duy nhất của chủ đề; tên chủ đề luôn đi kèm. */
const categoryDots: Record<HandbookCategory, string> = {
   cv: "bg-emerald-600",
   "phong-van": "bg-sky-600",
   luong: "bg-amber-500",
   "chon-cong-ty": "bg-violet-600",
   "ky-nang": "bg-rose-500",
};

export function CategoryLabel({ category, className = "" }: { category: HandbookCategory; className?: string }) {
   const t = useTranslations("handbook.categories");
   return (
      <span className={`flex items-center gap-2 self-start text-[13px] font-medium text-slate-600 ${className}`}>
         <span className={`h-2 w-2 shrink-0 rounded-full ${categoryDots[category]}`} aria-hidden="true" />
         {t(category)}
      </span>
   );
}

export function ReadingTime({ article, className = "" }: { article: HandbookArticle; className?: string }) {
   const t = useTranslations("handbook");
   return <p className={`whitespace-nowrap text-[13px] text-slate-500 ${className}`}>{t("readingTime", { minutes: readingMinutes(article) })}</p>;
}

/** Tấm nền trắng chung của các trang cẩm nang, nổi trên nền xám do RouteAwareMain đặt. */
export const handbookPanelClass = "rounded-[32px] bg-white px-5 py-8 shadow-sm ring-1 ring-slate-200/70 sm:px-8 md:px-12 md:py-12";
