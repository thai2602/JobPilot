import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { cleanApiText } from "../utils/content";
import { toVietnameseJobTitle } from "../utils/jobTitle";

export const JOB_TYPES = ["FULL_TIME", "PART_TIME", "INTERNSHIP", "CONTRACT", "HYBRID", "REMOTE"] as const;
export const JOB_LEVELS = [
   "NHAN_VIEN", "THUC_TAP_SINH", "TRUONG_NHOM", "QUAN_LY_GIAM_SAT",
   "TRUONG_PHO_PHONG", "GIAM_DOC", "PHO_GIAM_DOC", "TRUONG_CHI_NHANH",
] as const;

type JobType = (typeof JOB_TYPES)[number];
type JobLevel = (typeof JOB_LEVELS)[number];

const isJobType = (value: string): value is JobType => (JOB_TYPES as readonly string[]).includes(value);
const isJobLevel = (value: string): value is JobLevel => (JOB_LEVELS as readonly string[]).includes(value);

/** Tên tỉnh thành đã chuẩn hoá (giá trị gửi lên API) và khoá bản dịch tương ứng. */
const CITY_KEYS = {
   "Hà Nội": "hanoi",
   "Hồ Chí Minh": "hcm",
   "Đà Nẵng": "danang",
   "Toàn Quốc": "nationwide",
   "Việt Nam": "vietnam",
} as const;

const isPositive = (value?: number | null): value is number => typeof value === "number" && Number.isFinite(value) && value > 0;
/** API có thể trả lương theo đồng hoặc theo triệu. */
const toMillions = (value: number) => Math.abs(value) >= 100_000 ? value / 1_000_000 : value;

/** Định dạng dữ liệu tin tuyển dụng (lương, ngày, địa điểm...) theo ngôn ngữ đang chọn. */
export function useJobText() {
   const locale = useLocale();
   const t = useTranslations("jobData");

   return useMemo(() => {
      const tag = locale === "en" ? "en-GB" : "vi-VN";
      const number = (value: number, options?: Intl.NumberFormatOptions) => value.toLocaleString(tag, options);
      const oneDecimal = (value: number) => number(value, { maximumFractionDigits: 1 });
      const salaryValue = (value: number) => oneDecimal(toMillions(value));

      return {
         locale,
         number,
         /** Ngày dạng ngắn; null khi không có hoặc không đọc được. */
         date(value?: string | null): string | null {
            if (!value) return null;
            const date = new Date(value);
            return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString(tag);
         },
         salary(minimum?: number | null, maximum?: number | null): string {
            if (isPositive(minimum) && isPositive(maximum)) {
               if (minimum === maximum) return t("salary.single", { value: salaryValue(minimum) });
               return t("salary.range", { min: salaryValue(minimum), max: salaryValue(maximum) });
            }
            if (isPositive(minimum)) return t("salary.from", { value: salaryValue(minimum) });
            if (isPositive(maximum)) return t("salary.upTo", { value: salaryValue(maximum) });
            return t("salary.negotiable");
         },
         /** Số tiền đầy đủ tính bằng đồng. */
         vnd: (value: number) => t("vnd", { value: number(Math.round(value)) }),
         /** Đồng → "15,5 triệu" để đọc nhanh. */
         millions: (value: number) => t("millions", { value: oneDecimal(value / 1_000_000) }),
         /** Giá trị đã tính sẵn theo triệu, dạng rút gọn "15 tr". */
         shortMillions: (value: number) => t("shortMillions", { value: oneDecimal(value) }),
         jobType: (value?: string | null) => value && isJobType(value) ? t(`jobType.${value}`) : t("jobType.unknown"),
         /** Rỗng khi tin không ghi hình thức. */
         optionalJobType: (value?: string | null) => value && isJobType(value) ? t(`jobType.${value}`) : cleanApiText(value),
         jobLevel: (value?: string | null) => value && isJobLevel(value) ? t(`jobLevel.${value}`) : cleanApiText(value),
         city: (value: string) => value in CITY_KEYS ? t(`city.${CITY_KEYS[value as keyof typeof CITY_KEYS]}`) : value,
         /** `unknown` là câu dùng khi tin không ghi kinh nghiệm. */
         experience(value: string | null | undefined, unknown: string): string {
            const text = cleanApiText(value);
            if (!text) return unknown;
            if (/không\s*yêu\s*cầu/i.test(text)) return t("experience.none");
            // Bản tiếng Anh dịch được các dạng phổ biến: "2 năm", "3 - 5 năm", "6 tháng"
            const match = locale === "en" ? text.match(/^(\d+)(?:\s*-\s*(\d+))?\s*(năm|tháng)$/i) : null;
            if (match) {
               const [, from, to, unit] = match;
               const months = unit.toLowerCase() === "tháng";
               if (to) return t(months ? "experience.monthRange" : "experience.yearRange", { value: `${from}–${to}` });
               return t(months ? "experience.monthCount" : "experience.yearCount", { count: Number(from) });
            }
            if (/(năm|tháng|kinh nghiệm)/i.test(text)) return text;
            return t("experience.years", { value: text });
         },
         /** Kinh nghiệm đúng như nguồn tin ghi; chỉ bản tiếng Anh mới chuyển ngữ. */
         rawExperience(value?: string | null): string {
            return locale === "en" ? this.experience(value, "") : cleanApiText(value);
         },
         /** Số nhân viên do nguồn tin ghi, ví dụ "100-499 nhân viên". */
         companySize: (value: string) => locale === "en" ? value.replace(/\s*nhân viên$/i, " employees") : value,
         /** Tên việc chỉ được việt hoá khi đang xem tiếng Việt. */
         title: (value: string) => locale === "en" ? value : toVietnameseJobTitle(value),
      };
   }, [locale, t]);
}

export type JobText = ReturnType<typeof useJobText>;
