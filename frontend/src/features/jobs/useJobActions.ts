import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { savedJobsApi } from "../../services/savedJobsApi";
import { readAuthUser } from "../../utils/auth";
import type { Job } from "./jobMapping";

const SAVED_JOBS_STORAGE_KEY = "jobpilot_saved_jobs";
const DATA_UPDATED_EVENT = "jobpilot-data-updated";

/** Bản ghi lưu trong localStorage; GlobalSavedTray và các trang khác cũng đọc chung khoá này. */
type StoredJob = Partial<Omit<Job, "id">> & { title: string; company: string; id?: number | string; jobId?: number; serverId?: number; [key: string]: unknown };

export type Toast = { kind: "success" | "error"; message: string };

const readStoredList = <T,>(key: string): T[] => {
   if (typeof window === "undefined") return [];
   try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(Boolean) as T[] : [];
   } catch {
      return [];
   }
};

const normalizedText = (value: unknown) => String(value ?? "").trim().toLowerCase();

const sameJob = (stored: StoredJob, job: Job): boolean => {
   const storedJobId = Number(stored?.jobId);
   const jobId = Number(job?.id);
   if (Number.isFinite(storedJobId) && Number.isFinite(jobId) && storedJobId === jobId) return true;
   return normalizedText(stored?.company) === normalizedText(job?.company)
      && normalizedText(stored?.title) === normalizedText(job?.title);
};

const getSavedRecordId = (savedJob: StoredJob): number | undefined => {
   const explicitId = Number(savedJob?.serverId);
   if (Number.isInteger(explicitId) && explicitId > 0) return explicitId;
   const id = String(savedJob?.id ?? "");
   if (!id.startsWith("api-saved-")) return undefined;
   const parsed = Number(id.slice("api-saved-".length));
   return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
};

export const jobKey = (job: Job) => (job.id ? `job-${job.id}` : `${job.company}-${job.title}`);

/**
 * Lưu việc làm: gọi API khi đã đăng nhập, đồng bộ danh sách với localStorage
 * và giữa các tab qua sự kiện "storage" / "jobpilot-data-updated".
 */
export function useJobActions() {
   const t = useTranslations("jobs.actions");
   const [savedJobs, setSavedJobs] = useState<StoredJob[]>([]);
   const [hydrated, setHydrated] = useState(false);
   const [savingJobKey, setSavingJobKey] = useState<string | null>(null);
   const [toast, setToast] = useState<Toast | null>(null);

   useEffect(() => {
      setSavedJobs(readStoredList(SAVED_JOBS_STORAGE_KEY));
      setHydrated(true);
   }, []);

   useEffect(() => {
      if (!hydrated) return;
      localStorage.setItem(SAVED_JOBS_STORAGE_KEY, JSON.stringify(savedJobs));
      window.dispatchEvent(new Event(DATA_UPDATED_EVENT));
   }, [savedJobs, hydrated]);

   useEffect(() => {
      const syncFromStorage = () => {
         const nextSavedJobs = readStoredList<StoredJob>(SAVED_JOBS_STORAGE_KEY);
         setSavedJobs((current) => JSON.stringify(current) === JSON.stringify(nextSavedJobs) ? current : nextSavedJobs);
      };
      const handleStorage = (event: StorageEvent) => {
         if (event.key === SAVED_JOBS_STORAGE_KEY || event.key === null) {
            syncFromStorage();
         }
      };
      window.addEventListener(DATA_UPDATED_EVENT, syncFromStorage);
      window.addEventListener("storage", handleStorage);
      return () => {
         window.removeEventListener(DATA_UPDATED_EVENT, syncFromStorage);
         window.removeEventListener("storage", handleStorage);
      };
   }, []);

   useEffect(() => {
      if (!toast) return;
      const timeoutId = window.setTimeout(() => setToast(null), 2600);
      return () => window.clearTimeout(timeoutId);
   }, [toast]);

   const showToast = (message: string, kind: Toast["kind"] = "success") => setToast({ message, kind });

   const isSaved = (job: Job) => savedJobs.some((item) => sameJob(item, job));
   const isSaving = (job: Job) => savingJobKey === jobKey(job);

   const toggleSaved = async (job: Job) => {
      if (savingJobKey) return;
      setSavingJobKey(jobKey(job));

      const existing = savedJobs.find((item) => sameJob(item, job));
      try {
         if (existing) {
            const serverSavedId = getSavedRecordId(existing);
            if (readAuthUser() && serverSavedId) await savedJobsApi.remove(serverSavedId);
            setSavedJobs((current) => current.filter((item) => !sameJob(item, job)));
            showToast(t("removed", { title: job.title }));
            return;
         }

         let id = `${job.company}-${job.title}-${Date.now()}`;
         let serverId: number | undefined;
         if (job.id && readAuthUser()) {
            const saved = await savedJobsApi.create(job.id);
            serverId = saved.id;
            id = `api-saved-${saved.id}`;
         }
         // Lưu số liệu gốc để trang "đã lưu" hiển thị theo ngôn ngữ đang chọn
         const { salary: _salary, ...rest } = job;
         const newSavedJob: StoredJob = {
            ...rest, id, serverId, jobId: job.id, place: job.city, type: job.jobType ?? "", savedAt: new Date().toISOString(),
         };
         setSavedJobs((current) => [newSavedJob, ...current.filter((item) => !sameJob(item, job))]);
         showToast(t("saved", { title: job.title, company: job.company }));
      } catch (err) {
         console.error("Backend saved-job action failed:", err);
         showToast(
            err instanceof Error ? t("updateFailed", { message: err.message }) : t("updateFailedServer"),
            "error",
         );
      } finally {
         setSavingJobKey(null);
      }
   };

   return {
      isSaved,
      isSaving,
      toggleSaved,
      toast,
      showToast,
   };
}
