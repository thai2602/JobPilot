import type { StaticImageData } from "next/image";
import { companyAvatars } from "../companies/companyAssets";
import type { ApiJob } from "../../services/jobsApi";
import { cleanApiText } from "../../utils/content";
import type { useTranslations } from "next-intl";
import type { JobText } from "../../i18n/useJobText";

/** Job đã được chuẩn hoá để hiển thị trên các trang tìm việc. */
export type Job = {
   id?: number;
   title: string;
   company: string;
   companyColor: string;
   companyDescription: string;
   description: string;
   place: string;
   /** Tên tỉnh thành chuẩn hoá, không phụ thuộc ngôn ngữ (dùng khi lưu tin) */
   city: string;
   salaryMin: number | null;
   salaryMax: number | null;
   jobType?: string;
   field: string;
   type: string;
   salary: string;
   tags: string[];
   hot: boolean;
   posted: string;
   image: string | StaticImageData;
   companyUrl: string;
   slug?: string;
   requirements?: string;
   benefits?: string;
   jobLevel?: string;
   experienceYears?: string;
   expiredAt?: string;
   /** Đã đóng hoặc quá hạn nộp: hiển thị để tham khảo */
   expired: boolean;
   /** "dd/mm/yyyy" hoặc null khi tin không có hạn nộp */
   deadline: string | null;
   locationAddress?: string;
};

export type JobsText = ReturnType<typeof useTranslations<"jobs">>;

/** Các hình thức làm việc có trong bộ lọc. */
export const jobTypeFilters = ["FULL_TIME", "PART_TIME", "INTERNSHIP"] as const;

export const locationOptions = ["Hà Nội", "Hồ Chí Minh", "Đà Nẵng", "Toàn Quốc"];

export const formatLocation = (city?: string, address?: string): string => {
   const source = `${city ?? ""} ${address ?? ""}`;
   if (/hà nội/i.test(source)) return "Hà Nội";
   if (/(hồ chí minh|tp\.?\s*hcm|thành phố hồ chí minh)/i.test(source)) return "Hồ Chí Minh";
   if (/đà nẵng/i.test(source)) return "Đà Nẵng";
   if (/toàn quốc/i.test(source)) return "Toàn Quốc";
   return cleanApiText(city) || "Việt Nam";
};

export const mapApiJob = (apiJob: ApiJob, text: JobText, t: JobsText): Job => {
   const city = formatLocation(apiJob.locationCity, apiJob.locationAddress);
   const deadline = text.date(apiJob.expiredAt);
   return {
      id: apiJob.id,
      title: apiJob.title,
      company: apiJob.company?.name || "",
      companyColor: apiJob.company?.color || "#0ea5e9",
      companyDescription: cleanApiText(apiJob.company?.description),
      description: cleanApiText(apiJob.description),
      requirements: cleanApiText(apiJob.requirements),
      benefits: cleanApiText(apiJob.benefits),
      place: text.city(city),
      city,
      salaryMin: apiJob.salaryMin ?? null,
      salaryMax: apiJob.salaryMax ?? null,
      jobType: apiJob.jobType,
      locationAddress: apiJob.locationAddress,
      field: cleanApiText(apiJob.industry) || t("mapping.otherField"),
      type: text.jobType(apiJob.jobType),
      salary: text.salary(apiJob.salaryMin, apiJob.salaryMax),
      // Địa điểm đã có chip riêng nên không lặp lại trong tag
      tags: [
         apiJob.jobLevel ? text.jobLevel(apiJob.jobLevel) : null,
         apiJob.experienceYears ? text.experience(apiJob.experienceYears, t("mapping.unknownExperience")) : null,
      ].filter((tag): tag is string => Boolean(tag)),
      hot: false,
      posted: apiJob.expired ? t("mapping.expiredOn", { date: deadline ?? "" }).trim() : t("mapping.justUpdated"),
      expired: Boolean(apiJob.expired),
      deadline,
      image: apiJob.company?.logoUrl || companyAvatars[0],
      companyUrl: `/cong-ty/${apiJob.company?.slug ?? ""}`,
      slug: apiJob.slug,
      jobLevel: apiJob.jobLevel,
      experienceYears: apiJob.experienceYears,
      expiredAt: apiJob.expiredAt,
   };
};
