import type { ApiJob } from "../../services/jobsApi";
import type { JobRecommendation } from "../../services/recommendationsApi";
import { cleanApiText, splitApiText } from "../../utils/content";
import { toVietnameseJobTitle } from "../../utils/jobTitle";
import { formatSalaryRange } from "../../utils/salary";
import { jobLevelLabels, jobTypeLabels } from "../jobs/jobMapping";

const levelLabel = (value?: string | null): string => (value && jobLevelLabels[value]) || cleanApiText(value);
const typeLabel = (value?: string | null): string => (value && jobTypeLabels[value]) || cleanApiText(value);

export type HomeJob = {
   id?: number;
   slug?: string;
   title: string;
   company: string;
   companySlug?: string;
   place: string;
   salary: string;
   tags: string[];
   industry?: string;
   expired: boolean;
};

export const RECOMMENDATION_GROUP = "Gợi ý phù hợp với CV";

export const mapHomeJob = (job: ApiJob): HomeJob => ({
   id: job.id,
   slug: job.slug,
   title: toVietnameseJobTitle(job.title),
   company: cleanApiText(job.company?.name) || "Doanh nghiệp đang cập nhật",
   companySlug: job.company?.slug,
   place: cleanApiText(job.locationCity) || cleanApiText(job.locationAddress) || "Địa điểm linh hoạt",
   salary: formatSalaryRange(job.salaryMin, job.salaryMax),
   industry: cleanApiText(job.industry) || "Ngành nghề khác",
   expired: Boolean(job.expired),
   tags: Array.from(new Set([
      levelLabel(job.jobLevel),
      typeLabel(job.jobType),
      cleanApiText(job.experienceYears),
      ...splitApiText(job.requirements, 2),
   ].filter(Boolean))).slice(0, 3),
});

export const mapRecommendation = (job: JobRecommendation): HomeJob => ({
   id: job.jobId,
   slug: job.slug,
   title: toVietnameseJobTitle(job.title),
   company: cleanApiText(job.company?.name) || "Doanh nghiệp đang cập nhật",
   companySlug: job.company?.slug,
   place: cleanApiText(job.locationCity) || cleanApiText(job.locationAddress) || "Địa điểm linh hoạt",
   salary: formatSalaryRange(job.salaryMin, job.salaryMax),
   industry: RECOMMENDATION_GROUP,
   expired: false,
   tags: (job.matchedSkills.length ? job.matchedSkills : [levelLabel(job.jobLevel), typeLabel(job.jobType)])
      .filter((tag): tag is string => Boolean(tag))
      .slice(0, 3),
});

export type RecruitmentTrendPoint = {
   month: string;
   jobs: number;
   companies: number;
   salary: number;
};

export type DistributionPoint = {
   name: string;
   value: number;
   color: string;
};

export type SalaryPoint = {
   position: string;
   salary: number;
   color: string;
};

const chartColors = ["#059669", "#0284c7", "#7c3aed", "#ea580c", "#f59e0b"];

/** Lương theo triệu đồng; API có thể trả theo đồng hoặc theo triệu. */
const salaryInMillions = (job: Pick<ApiJob, "salaryMin" | "salaryMax">): number[] =>
   [job.salaryMin, job.salaryMax]
      .filter((value): value is number => typeof value === "number" && value > 0)
      .map((value) => value >= 100_000 ? value / 1_000_000 : value);

const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

const parseDate = (value?: string): Date | null => {
   if (!value) return null;
   const date = new Date(value);
   return Number.isNaN(date.getTime()) ? null : date;
};

/** Số tin, số công ty và lương trung bình theo tháng tạo tin, sáu tháng gần nhất. */
export const buildRecruitmentTrend = (jobs: ApiJob[]): RecruitmentTrendPoint[] => {
   const now = new Date();
   const months = Array.from({ length: 6 }, (_, index) => new Date(now.getFullYear(), now.getMonth() - 5 + index, 1));

   return months.map((month) => {
      const monthlyJobs = jobs.filter((job) => {
         const createdAt = parseDate(job.createdAt);
         return createdAt
            && createdAt.getFullYear() === month.getFullYear()
            && createdAt.getMonth() === month.getMonth();
      });
      const salaries = monthlyJobs
         .map((job) => {
            const values = salaryInMillions(job);
            return values.length ? average(values) : 0;
         })
         .filter((value) => value > 0);

      return {
         month: `T${month.getMonth() + 1}`,
         jobs: monthlyJobs.length,
         companies: new Set(monthlyJobs.map((job) => job.company?.id ?? job.company?.name).filter(Boolean)).size,
         salary: salaries.length ? Math.round(average(salaries)) : 0,
      };
   });
};

export const buildJobDistribution = (jobs: ApiJob[]): DistributionPoint[] => {
   const counts = new Map<string, number>();
   jobs.forEach((job) => {
      const industry = cleanApiText(job.industry) || "Ngành khác";
      counts.set(industry, (counts.get(industry) ?? 0) + 1);
   });
   return Array.from(counts.entries())
      .sort((left, right) => right[1] - left[1])
      .slice(0, 5)
      .map(([name, value], index) => ({ name, value, color: chartColors[index % chartColors.length] }));
};

export const buildSalaryByPosition = (jobs: ApiJob[]): SalaryPoint[] => {
   const groups = new Map<string, number[]>();
   jobs.forEach((job) => {
      const values = salaryInMillions(job);
      if (!values.length) return;
      const level = levelLabel(job.jobLevel) || "Khác";
      groups.set(level, [...(groups.get(level) ?? []), average(values)]);
   });

   return Array.from(groups.entries())
      .sort((left, right) => right[1].length - left[1].length)
      .slice(0, 5)
      .map(([position, salaries], index) => ({
         position,
         salary: Math.round(average(salaries) * 10) / 10,
         color: chartColors[index % chartColors.length],
      }));
};
