import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useJobText } from "../../i18n/useJobText";
import { companiesApi, type CompanyDirectoryResponse } from "../../services/companiesApi";
import { jobsApi, type ApiJob, type SalaryInsights } from "../../services/jobsApi";
import { recommendationsApi, type JobRecommendation } from "../../services/recommendationsApi";
import { readAuthUser } from "../../utils/auth";
import { getActiveCvId } from "../../utils/cv";
import { mapApiCompany, type CompanyItem } from "../companies/companyMapping";
import {
   buildJobDistribution,
   buildRecruitmentTrend,
   buildSalaryByPosition,
   mapHomeJob,
   mapRecommendation,
   type DistributionPoint,
   type HomeJob,
   type RecruitmentTrendPoint,
   type SalaryPoint,
} from "./homeData";

/** Số tin lấy về để vẽ biểu đồ tuyển dụng. */
const CHART_SAMPLE_SIZE = 100;

/** loading → chưa có kết quả; error → API lỗi; ready → đã có dữ liệu thật (có thể rỗng). */
export type SectionStatus = "loading" | "ready" | "error";

export type HomeData = {
   jobsStatus: SectionStatus;
   jobs: HomeJob[];
   /** true khi danh sách là gợi ý theo CV của người dùng thay vì tin mới */
   personalized: boolean;
   insights: SalaryInsights | null;
   chartsStatus: SectionStatus;
   recruitmentTrend: RecruitmentTrendPoint[];
   jobDistribution: DistributionPoint[];
   salaryByPosition: SalaryPoint[];
   companiesStatus: SectionStatus;
   companies: CompanyItem[];
   totalCompanies: number | null;
};

const initialData: HomeData = {
   jobsStatus: "loading",
   jobs: [],
   personalized: false,
   insights: null,
   chartsStatus: "loading",
   recruitmentTrend: [],
   jobDistribution: [],
   salaryByPosition: [],
   companiesStatus: "loading",
   companies: [],
   totalCompanies: null,
};

const valueOf = <T,>(result: PromiseSettledResult<T>): T | null => (result.status === "fulfilled" ? result.value : null);

/** Dữ liệu thô từ API; phần hiển thị được dựng lại mỗi khi đổi ngôn ngữ. */
type HomeResults = {
   latest: ApiJob[] | null;
   recommended: JobRecommendation[];
   insights: SalaryInsights | null;
   chartJobs: ApiJob[] | null;
   directory: CompanyDirectoryResponse | null;
};

/** Tải song song tin mới (hoặc gợi ý theo CV), thống kê lương và công ty nổi bật. */
export function useHomeData(): HomeData {
   const [results, setResults] = useState<HomeResults | null>(null);
   const text = useJobText();
   const t = useTranslations("home");
   const companyText = useTranslations("companyData");

   useEffect(() => {
      let cancelled = false;

      const load = async () => {
         const authUser = readAuthUser();
         const cvId = getActiveCvId();
         const [jobsResult, chartJobsResult, insightsResult, directoryResult, recommendationsResult] = await Promise.allSettled([
            jobsApi.list({ offset: 0, limit: 6 }),
            jobsApi.list({ offset: 0, limit: CHART_SAMPLE_SIZE }),
            jobsApi.salaryInsights(),
            companiesApi.directory({ limit: 8, sort: "featured" }),
            authUser && cvId ? recommendationsApi.forCv({ cvId, limit: 6 }) : Promise.resolve(null),
         ]);
         if (cancelled) return;

         setResults({
            latest: valueOf(jobsResult),
            recommended: valueOf(recommendationsResult)?.recommendations ?? [],
            insights: valueOf(insightsResult),
            chartJobs: valueOf(chartJobsResult),
            directory: valueOf(directoryResult),
         });
      };

      void load();
      return () => {
         cancelled = true;
      };
   }, []);

   return useMemo(() => {
      if (!results) return initialData;
      const { latest, recommended, insights, chartJobs, directory } = results;
      const monthLabel = (month: Date) => t("charts.month", {
         month: month.getMonth() + 1,
         short: month.toLocaleDateString("en-GB", { month: "short" }),
      });

      return {
         jobsStatus: latest || recommended.length ? "ready" : "error",
         jobs: recommended.length
            ? recommended.map((job) => mapRecommendation(job, text, t))
            : (latest ?? []).map((job) => mapHomeJob(job, text, t)),
         personalized: recommended.length > 0,
         insights,
         chartsStatus: chartJobs ? "ready" : "error",
         recruitmentTrend: chartJobs ? buildRecruitmentTrend(chartJobs, monthLabel) : [],
         jobDistribution: chartJobs ? buildJobDistribution(chartJobs, t("fallback.otherIndustry")) : [],
         salaryByPosition: chartJobs ? buildSalaryByPosition(chartJobs, text, t("fallback.otherLevel")) : [],
         companiesStatus: directory ? "ready" : "error",
         companies: (directory?.items ?? []).map((company) => mapApiCompany(company, companyText, text)),
         totalCompanies: directory?.total ?? null,
      };
   }, [results, text, t, companyText]);
}
