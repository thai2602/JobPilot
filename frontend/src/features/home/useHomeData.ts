import { useEffect, useState } from "react";
import { companiesApi } from "../../services/companiesApi";
import { jobsApi, type SalaryInsights } from "../../services/jobsApi";
import { recommendationsApi } from "../../services/recommendationsApi";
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

/** Tải song song tin mới (hoặc gợi ý theo CV), thống kê lương và công ty nổi bật. */
export function useHomeData(): HomeData {
   const [data, setData] = useState<HomeData>(initialData);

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

         const latest = valueOf(jobsResult);
         const recommended = valueOf(recommendationsResult)?.recommendations ?? [];
         const directory = valueOf(directoryResult);
         const chartJobs = valueOf(chartJobsResult);

         setData({
            jobsStatus: latest || recommended.length ? "ready" : "error",
            jobs: recommended.length ? recommended.map(mapRecommendation) : (latest ?? []).map(mapHomeJob),
            personalized: recommended.length > 0,
            insights: valueOf(insightsResult),
            chartsStatus: chartJobs ? "ready" : "error",
            recruitmentTrend: chartJobs ? buildRecruitmentTrend(chartJobs) : [],
            jobDistribution: chartJobs ? buildJobDistribution(chartJobs) : [],
            salaryByPosition: chartJobs ? buildSalaryByPosition(chartJobs) : [],
            companiesStatus: directory ? "ready" : "error",
            companies: (directory?.items ?? []).map(mapApiCompany),
            totalCompanies: directory?.total ?? null,
         });
      };

      void load();
      return () => {
         cancelled = true;
      };
   }, []);

   return data;
}
