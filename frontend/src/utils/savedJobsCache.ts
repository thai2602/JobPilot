import type { ApiSavedJob } from "../services/savedJobsApi";

const STORAGE_KEY = "jobpilot_saved_jobs";

type CachedSavedJob = { id?: string; title?: string; company?: string; [key: string]: unknown };

const readCache = (): CachedSavedJob[] => {
   try {
      const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      return Array.isArray(parsed) ? parsed.filter(Boolean) as CachedSavedJob[] : [];
   } catch {
      return [];
   }
};

/** Đưa danh sách tin đã lưu trên server vào localStorage để các trang tin biết tin nào đã lưu. */
export function cacheSavedJobs(serverSavedJobs: ApiSavedJob[]) {
   const serverItems = serverSavedJobs.map((saved) => ({
      id: `api-saved-${saved.id}`,
      jobId: saved.job.id,
      title: saved.job.title,
      company: saved.job.company?.name,
      place: saved.job.locationCity,
      salaryMin: saved.job.salaryMin ?? null,
      salaryMax: saved.job.salaryMax ?? null,
      type: saved.job.jobType,
      savedAt: saved.savedAt,
   }));
   const localOnly = readCache().filter((local) =>
      !local.id?.startsWith("api-saved-") &&
      !serverItems.some((server) => server.title === local.title && server.company === local.company),
   );
   localStorage.setItem(STORAGE_KEY, JSON.stringify([...serverItems, ...localOnly]));
   window.dispatchEvent(new Event("jobpilot-data-updated"));
}
