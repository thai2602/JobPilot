import { apiRequest, buildApiUrl } from "./httpClient";

export interface ApiJobCompany {
  id?: number;
  name?: string;
  slug?: string;
  logoUrl?: string;
  color?: string;
  description?: string;
}

export interface ApiJob {
  id: number;
  company?: ApiJobCompany;
  title: string;
  slug: string;
  industryId?: number;
  industry?: string;
  jobType?: string;
  jobLevel?: string;
  experienceYears?: string;
  salaryMin?: number;
  salaryMax?: number;
  currency?: string;
  locationCity?: string;
  locationAddress?: string;
  description?: string;
  requirements?: string;
  benefits?: string;
  status?: string;
  expiredAt?: string;
  createdAt?: string;
  updatedAt?: string;
  isDeleted?: boolean;
  /** Tin đã đóng hoặc quá hạn nộp: vẫn hiển thị để tham khảo */
  expired?: boolean;
}

export interface JobListParams {
  offset?: number;
  limit?: number;
  search?: string;
  location?: string;
  jobType?: string;
  jobLevel?: string;
}

/** Nhóm thống kê lương (triệu/tháng): trung vị và khoảng giữa 50% số tin. */
export interface SalaryGroup {
  key: string;
  count: number;
  median: number;
  p25: number;
  p75: number;
}

export interface SalaryInsights {
  totalJobs: number;
  jobsWithSalary: number;
  overall: SalaryGroup | null;
  byLevel: SalaryGroup[];
  byIndustry: SalaryGroup[];
}

const listPath = (params: JobListParams = {}) => {
  const url = new URL(buildApiUrl("/api/jobs", params));
  return `${url.pathname}${url.search}`;
};

export const jobsApi = {
  list(params: JobListParams = {}): Promise<ApiJob[]> {
    return apiRequest<ApiJob[]>(listPath(params), { auth: false });
  },

  salaryInsights(): Promise<SalaryInsights> {
    return apiRequest<SalaryInsights>("/api/jobs/salary-insights", { auth: false });
  },

  /** Tin có lương gần mức mong muốn (triệu/tháng), tin còn hạn trước. */
  nearSalary(targetMillions: number, limit = 6): Promise<ApiJob[]> {
    const url = new URL(buildApiUrl("/api/jobs/salary-insights/jobs", { target: targetMillions, limit }));
    return apiRequest<ApiJob[]>(`${url.pathname}${url.search}`, { auth: false });
  },

  getById(id: number): Promise<ApiJob> {
    return apiRequest<ApiJob>(`/api/jobs/${encodeURIComponent(String(id))}`, { auth: false });
  },

  getBySlug(slug: string): Promise<ApiJob> {
    return apiRequest<ApiJob>(`/api/jobs/slug/${encodeURIComponent(slug)}`, { auth: false });
  },

  ping(): Promise<void> {
    return apiRequest<void>(listPath({ offset: 0, limit: 1 }), {
      method: "HEAD",
      auth: false,
      responseType: "void",
    });
  },
};
