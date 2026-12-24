'use client';

import Link from "next/link";
import { Loader2, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { JOB_TYPES, useJobText, type JobText } from "../../i18n/useJobText";
import { savedJobsApi, type ApiSavedJob } from "../../services/savedJobsApi";
import { readAuthUser, subscribeAuthUserChange } from "../../utils/auth";
import { generateSlug } from "../../utils/slug";

const SAVED_JOBS_STORAGE_KEY = "jobpilot_saved_jobs";
const DATA_UPDATED_EVENT = "jobpilot-data-updated";

type AuthState = "checking" | "authenticated" | "guest";

type SavedJobItem = {
  id: string;
  serverId?: number;
  jobId?: number;
  slug?: string;
  title: string;
  company: string;
  place?: string;
  /** Chữ đã định dạng sẵn, chỉ có ở tin lưu từ bản cũ */
  salary?: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  /** Mã hình thức (FULL_TIME...) hoặc chữ tiếng Việt ở tin lưu từ bản cũ */
  type?: string;
  savedAt?: string;
};

const asNonEmptyString = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

const asNumber = (value: unknown): number | undefined => {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const parseServerId = (id: string): number | undefined => {
  if (!id.startsWith("api-saved-")) return undefined;
  const parsed = Number(id.slice("api-saved-".length));
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
};

const LEGACY_TYPES: Record<string, string> = {
  "Toàn thời gian": "FULL_TIME",
  "Bán thời gian": "PART_TIME",
  "Hợp đồng": "CONTRACT",
  "Thực tập": "INTERNSHIP",
  "Làm việc từ xa": "REMOTE",
  "Làm việc linh hoạt": "HYBRID",
};

/** null nghĩa là tin không công bố mức đó; undefined là bản ghi không có số liệu. */
const asAmount = (value: unknown): number | null | undefined => (value === null ? null : asNumber(value));

const normalizeCachedJob = (value: unknown, index: number): SavedJobItem | null => {
  if (!value || typeof value !== "object") return null;

  const raw = value as Record<string, unknown>;
  const title = asNonEmptyString(raw.title);
  if (!title) return null;

  const company = asNonEmptyString(raw.company) ?? "";
  const suppliedId = asNonEmptyString(raw.id) ?? (typeof raw.id === "number" ? String(raw.id) : undefined);
  const generatedId = `local-${generateSlug(`${title}-${company}`) || "saved-job"}-${index}`;
  const id = suppliedId ?? generatedId;

  return {
    id,
    serverId: parseServerId(id),
    jobId: asNumber(raw.jobId),
    slug: asNonEmptyString(raw.slug),
    title,
    company,
    place: asNonEmptyString(raw.place) ?? asNonEmptyString(raw.locationCity),
    salary: asNonEmptyString(raw.salary),
    salaryMin: asAmount(raw.salaryMin),
    salaryMax: asAmount(raw.salaryMax),
    type: asNonEmptyString(raw.type) ?? asNonEmptyString(raw.jobType),
    savedAt: asNonEmptyString(raw.savedAt),
  };
};

const readCachedSavedJobs = (): SavedJobItem[] => {
  if (typeof window === "undefined") return [];

  try {
    const raw = localStorage.getItem(SAVED_JOBS_STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.flatMap((value, index) => {
      const item = normalizeCachedJob(value, index);
      return item ? [item] : [];
    });
  } catch {
    return [];
  }
};

const mapApiSavedJob = (savedJob: ApiSavedJob): SavedJobItem => ({
  id: `api-saved-${savedJob.id}`,
  serverId: savedJob.id,
  jobId: savedJob.job.id,
  slug: savedJob.job.slug,
  title: savedJob.job.title,
  company: savedJob.job.company?.name?.trim() || "",
  place: savedJob.job.locationCity,
  salaryMin: savedJob.job.salaryMin ?? null,
  salaryMax: savedJob.job.salaryMax ?? null,
  type: savedJob.job.jobType,
  savedAt: savedJob.savedAt,
});

const jobIdentity = (item: SavedJobItem): string =>
  item.jobId
    ? `job:${item.jobId}`
    : `text:${item.title.trim().toLowerCase()}::${item.company.trim().toLowerCase()}`;

const mergeServerAndLocalJobs = (serverJobs: SavedJobItem[], localJobs: SavedJobItem[]): SavedJobItem[] => {
  const identities = new Set(serverJobs.map(jobIdentity));
  const localOnlyJobs = localJobs.filter((item) => {
    if (item.serverId) return false;
    const identity = jobIdentity(item);
    if (identities.has(identity)) return false;
    identities.add(identity);
    return true;
  });

  return [...serverJobs, ...localOnlyJobs];
};

const writeCachedSavedJobs = (items: SavedJobItem[]) => {
  const cacheItems = items.map(({ serverId: _serverId, ...item }) => item);
  localStorage.setItem(SAVED_JOBS_STORAGE_KEY, JSON.stringify(cacheItems));
};

const formatSavedDate = (value: string | undefined, text: JobText): string => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(text.locale === "en" ? "en-GB" : "vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
};

const salaryLabel = (item: SavedJobItem, text: JobText): string | undefined => {
  if (item.salary) return item.salary;
  if (item.salaryMin === undefined && item.salaryMax === undefined) return undefined;
  return text.salary(item.salaryMin, item.salaryMax);
};

const getJobHref = (item: SavedJobItem): string => {
  const slug = item.slug || generateSlug(`${item.title} ${item.company}`);
  return slug ? `/tim-viec/${slug}` : "/tim-viec";
};

const primaryBtn = "inline-flex items-center justify-center gap-2 rounded-xl bg-[#0f4c51] px-5 py-2.5 text-[14px] font-bold text-white transition-colors hover:bg-[#0b3a3e]";
const outlineBtn = "inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-[13.5px] font-bold text-slate-900 transition-colors hover:bg-slate-50";

function LoadingRows() {
  const t = useTranslations("saved");

  return (
    <div className="mt-6 divide-y divide-slate-200" role="status">
      <span className="sr-only">{t("loading")}</span>
      {[0, 1, 2].map((item) => (
        <div key={item} className="animate-pulse py-5">
          <div className="h-4 w-2/3 rounded bg-slate-100" />
          <div className="mt-3 h-3.5 w-1/3 rounded bg-slate-100" />
          <div className="mt-3 h-3.5 w-1/2 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export default function SavedJobsPage() {
  const t = useTranslations("saved");
  const text = useJobText();
  const [authState, setAuthState] = useState<AuthState>("checking");
  const [savedJobs, setSavedJobs] = useState<SavedJobItem[]>([]);
  const [loading, setLoading] = useState(true);
  // null: không lỗi; chuỗi rỗng: lỗi không kèm thông báo từ máy chủ
  const [syncFailure, setSyncFailure] = useState<string | null>(null);
  const loadError = syncFailure === null ? "" : syncFailure ? t("syncFailedDetail", { message: syncFailure }) : t("syncFailed");
  const [actionError, setActionError] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [removingId, setRemovingId] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const loadSavedJobs = useCallback(async (authenticated: boolean) => {
    const requestId = ++requestIdRef.current;
    const cachedJobs = readCachedSavedJobs();
    setSavedJobs(cachedJobs);
    setSyncFailure(null);
    setActionError("");

    if (!authenticated) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const response = await savedJobsApi.listMine();
      if (requestId !== requestIdRef.current) return;

      const serverJobs = Array.isArray(response) ? response.map(mapApiSavedJob) : [];
      const mergedJobs = mergeServerAndLocalJobs(serverJobs, cachedJobs);
      setSavedJobs(mergedJobs);
      writeCachedSavedJobs(mergedJobs);
      window.dispatchEvent(new Event(DATA_UPDATED_EVENT));
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      setSyncFailure(error instanceof Error ? error.message.trim() : "");
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const refreshForUser = (user = readAuthUser()) => {
      const authenticated = Boolean(user && localStorage.getItem("accessToken"));
      setAuthState(authenticated ? "authenticated" : "guest");
      void loadSavedJobs(authenticated);
    };

    refreshForUser();
    return subscribeAuthUserChange((user) => refreshForUser(user));
  }, [loadSavedJobs]);

  useEffect(() => {
    const syncFromCache = () => setSavedJobs(readCachedSavedJobs());
    const handleStorage = (event: StorageEvent) => {
      if (event.key === SAVED_JOBS_STORAGE_KEY || event.key === null) syncFromCache();
    };

    window.addEventListener(DATA_UPDATED_EVENT, syncFromCache);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(DATA_UPDATED_EVENT, syncFromCache);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  useEffect(() => {
    if (!announcement) return;
    const timeoutId = window.setTimeout(() => setAnnouncement(""), 2600);
    return () => window.clearTimeout(timeoutId);
  }, [announcement]);

  const handleRemove = async (item: SavedJobItem) => {
    if (removingId) return;

    setRemovingId(item.id);
    setActionError("");
    try {
      if (authState === "authenticated" && item.serverId) {
        await savedJobsApi.remove(item.serverId);
      }

      const updatedJobs = savedJobs.filter((savedJob) => savedJob.id !== item.id);
      setSavedJobs(updatedJobs);
      writeCachedSavedJobs(updatedJobs);
      window.dispatchEvent(new Event(DATA_UPDATED_EVENT));
      setAnnouncement(t("removed", { title: text.title(item.title) }));
    } catch (error) {
      setActionError(
        error instanceof Error && error.message.trim()
          ? t("removeFailedDetail", { message: error.message })
          : t("removeFailed"),
      );
    } finally {
      setRemovingId(null);
    }
  };

  const retry = () => void loadSavedJobs(authState === "authenticated");
  const showInitialLoading = (authState === "checking" || loading) && savedJobs.length === 0;

  return (
    <section className="rounded-[32px] bg-white px-5 py-8 shadow-sm ring-1 ring-slate-200/70 sm:px-8 md:px-12 md:py-12" aria-busy={loading}>
      <header className="flex flex-col gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-950">{t("title")}</h1>
          <p className="mt-2 text-[15px] text-slate-600">
            {showInitialLoading ? t("subtitle") : t("count", { count: savedJobs.length })}
          </p>
        </div>
        <Link href="/tim-viec" className={primaryBtn}>{t("findMore")}</Link>
      </header>

      {authState === "guest" && (
        <p className="mt-6 rounded-xl bg-slate-50 px-4 py-3 text-[14px] leading-6 text-slate-600">
          {t.rich("guestNotice", {
            login: (chunks) => (
              <Link href="/dang-nhap?next=%2Fviec-lam-da-luu" className="font-bold text-[#0f4c51] underline underline-offset-2">
                {chunks}
              </Link>
            ),
          })}
        </p>
      )}

      {loading && savedJobs.length > 0 && (
        <p role="status" className="mt-6 flex items-center gap-2 text-[13.5px] font-medium text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {t("syncing")}
        </p>
      )}

      {loadError && savedJobs.length > 0 && (
        <div role="alert" className="mt-6 flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[14px] font-medium leading-6 text-rose-700">{t("showingLocal", { error: loadError })}</p>
          <button type="button" onClick={retry} className={outlineBtn}>{t("retry")}</button>
        </div>
      )}

      {actionError && (
        <p role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[14px] font-medium text-rose-700">{actionError}</p>
      )}

      <p className="sr-only" aria-live="polite">{announcement}</p>

      {showInitialLoading ? (
        <LoadingRows />
      ) : loadError && savedJobs.length === 0 ? (
        <div role="alert" className="py-20 text-center">
          <p className="text-[17px] font-bold text-slate-950">{t("loadFailed")}</p>
          <p className="mx-auto mt-2 max-w-xl text-[14px] leading-6 text-rose-700">{loadError}</p>
          <button type="button" onClick={retry} className={`${primaryBtn} mt-5`}>{t("reload")}</button>
        </div>
      ) : savedJobs.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-[17px] font-bold text-slate-950">{t("emptyTitle")}</p>
          <p className="mt-2 text-[14px] text-slate-600">{t("emptyHint")}</p>
          <Link href="/tim-viec" className={`${primaryBtn} mt-5`}>{t("explore")}</Link>
        </div>
      ) : (
        <ul className="mt-2 divide-y divide-slate-200">
          {savedJobs.map((item) => {
            const jobHref = getJobHref(item);
            const title = text.title(item.title);
            const savedDate = formatSavedDate(item.savedAt, text);
            const salary = salaryLabel(item, text);
            const typeCode = item.type ? LEGACY_TYPES[item.type] ?? item.type.toUpperCase() : "";
            const type = typeCode === "REMOTE" ? t("remoteType")
              : typeCode === "HYBRID" ? t("hybridType")
                : (JOB_TYPES as readonly string[]).includes(typeCode) ? text.jobType(typeCode) : item.type;
            const details = [item.place && text.city(item.place), type].filter(Boolean).join(" · ");

            return (
              <li key={item.id} className="flex flex-col gap-3 py-5 md:flex-row md:items-center md:gap-6">
                <div className="min-w-0 flex-1">
                  <h2 className="text-[17px] font-bold leading-6 text-slate-950">
                    <Link href={jobHref} className="transition-colors hover:text-[#0f4c51] hover:underline">{title}</Link>
                  </h2>
                  <p className="mt-1 text-[14px] text-slate-700">{item.company || t("unknownCompany")}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] text-slate-500">
                    {salary && <span className="font-bold text-[#0f4c51]">{salary}</span>}
                    {details && <span>{details}</span>}
                  </p>
                </div>

                <div className="flex items-center gap-2 md:shrink-0">
                  {savedDate && <span className="mr-auto text-[12.5px] text-slate-500 md:mr-3">{t("savedOn", { date: savedDate })}</span>}
                  <Link href={jobHref} className={`${outlineBtn} ${savedDate ? "" : "mr-auto md:mr-0"}`}>{t("details")}</Link>
                  <button
                    type="button"
                    onClick={() => void handleRemove(item)}
                    disabled={Boolean(removingId)}
                    aria-label={t("removeLabel", { title })}
                    title={t("remove")}
                    className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 disabled:cursor-wait disabled:opacity-50"
                  >
                    {removingId === item.id
                      ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      : <Trash2 className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
