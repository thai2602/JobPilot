import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useJobText } from "../../i18n/useJobText";
import { jobsApi, type ApiJob } from "../../services/jobsApi";
import { locationOptions, mapApiJob, type Job } from "./jobMapping";

const PAGE_SIZE = 6;

export type JobFilters = {
   search: string;
   location: string | null;
   jobType: string | null;
   level: string | null;
};

const EMPTY_FILTERS: JobFilters = { search: "", location: null, jobType: null, level: null };

/** Danh sách việc làm từ API: lọc phía server, tải thêm theo trang, có trạng thái lỗi để thử lại. */
export function useJobsList() {
   const [filters, setFilters] = useState<JobFilters>(EMPTY_FILTERS);
   const [debouncedSearch, setDebouncedSearch] = useState("");
   const [apiJobs, setApiJobs] = useState<ApiJob[]>([]);
   const text = useJobText();
   const t = useTranslations("jobs");
   // Dựng lại khi đổi ngôn ngữ mà không cần tải lại dữ liệu
   const jobs: Job[] = useMemo(() => apiJobs.map((job) => mapApiJob(job, text, t)), [apiJobs, text, t]);
   const [hasMore, setHasMore] = useState(true);
   const [loading, setLoading] = useState(true);
   // message rỗng nghĩa là dùng câu báo lỗi mặc định theo ngôn ngữ
   const [failure, setFailure] = useState<{ message: string; more: boolean } | null>(null);
   const error = failure === null ? null : failure.message || t(failure.more ? "list.loadMoreFailed" : "list.loadFailedDetail");
   const [reloadKey, setReloadKey] = useState(0);
   // Bỏ kết quả của request cũ khi bộ lọc đã đổi
   const requestId = useRef(0);

   // Mở từ ô tìm kiếm trang chủ: /tim-viec?q=ke+toan&dia-diem=Hà+Nội
   useEffect(() => {
      const params = new URLSearchParams(window.location.search);
      const search = params.get("q")?.trim() ?? "";
      const location = locationOptions.find((option) => option === params.get("dia-diem")) ?? null;
      if (!search && !location) return;
      setFilters((current) => ({ ...current, search, location }));
      setDebouncedSearch(search);
   }, []);

   useEffect(() => {
      const timer = setTimeout(() => setDebouncedSearch(filters.search), 300);
      return () => clearTimeout(timer);
   }, [filters.search]);

   const fetchPage = useCallback((offset: number) => jobsApi.list({
      offset,
      limit: PAGE_SIZE,
      search: debouncedSearch || undefined,
      location: filters.location || undefined,
      jobType: filters.jobType || undefined,
      jobLevel: filters.level || undefined,
   }), [debouncedSearch, filters.location, filters.jobType, filters.level]);

   useEffect(() => {
      const id = ++requestId.current;
      setLoading(true);
      setFailure(null);
      fetchPage(0)
         .then((data) => {
            if (id !== requestId.current) return;
            setApiJobs(data);
            setHasMore(data.length === PAGE_SIZE);
         })
         .catch((err: unknown) => {
            if (id !== requestId.current) return;
            console.error("Không tải được danh sách việc làm:", err);
            setApiJobs([]);
            setHasMore(false);
            setFailure({ message: err instanceof Error ? err.message : "", more: false });
         })
         .finally(() => {
            if (id === requestId.current) setLoading(false);
         });
   }, [fetchPage, reloadKey]);

   const loadMore = () => {
      if (loading || !hasMore) return;
      const id = requestId.current;
      setLoading(true);
      setFailure(null);
      fetchPage(jobs.length)
         .then((data) => {
            if (id !== requestId.current) return;
            setApiJobs((current) => [...current, ...data]);
            setHasMore(data.length === PAGE_SIZE);
         })
         .catch((err: unknown) => {
            if (id !== requestId.current) return;
            console.error("Không tải thêm được việc làm:", err);
            setFailure({ message: err instanceof Error ? err.message : "", more: true });
         })
         .finally(() => {
            if (id === requestId.current) setLoading(false);
         });
   };

   const updateFilters = (patch: Partial<JobFilters>) => setFilters((current) => ({ ...current, ...patch }));
   const clearFilters = () => setFilters(EMPTY_FILTERS);
   const retry = () => setReloadKey((key) => key + 1);
   const hasActiveFilters = Boolean(filters.search || filters.location || filters.jobType || filters.level);

   return { jobs, filters, updateFilters, clearFilters, hasActiveFilters, loading, hasMore, loadMore, error, retry };
}
