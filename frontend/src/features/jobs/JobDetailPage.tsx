'use client';

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useJobText } from "../../i18n/useJobText";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import {
   ArrowLeft, MapPin, Wallet, Clock3, Bookmark,
   Building2, ExternalLink, Flame, CalendarClock,
   Briefcase, Star, ChevronRight,
} from "lucide-react";
import { generateSlug } from "../../utils/slug";
import { readAuthUser } from "../../utils/auth";
import { jobsApi, type ApiJob } from "../../services/jobsApi";
import { savedJobsApi } from "../../services/savedJobsApi";
import { mapApiJob, type Job } from "./jobMapping";

export default function JobDetailPage() {
   const router = useRouter();
   const params = useParams();
   const jobSlug = (params?.jobSlug as string) || "";

   const text = useJobText();
   const t = useTranslations("jobs");
   const [apiJob, setApiJob] = useState<ApiJob | null>(null);
   const job: Job | null = useMemo(() => apiJob && mapApiJob(apiJob, text, t), [apiJob, text, t]);
   // null: không lỗi; chuỗi rỗng: lỗi không kèm thông báo từ máy chủ; "missing": thiếu slug
   const [failure, setFailure] = useState<string | null>(null);
   const loadError = failure === null ? null : failure === "missing" ? t("detail.notFound") : failure || t("detail.loadFailed");
   const [reloadKey, setReloadKey] = useState(0);
   const [relatedApiJobs, setRelatedApiJobs] = useState<ApiJob[]>([]);
   const relatedJobs = useMemo(() => relatedApiJobs.map((item) => mapApiJob(item, text, t)), [relatedApiJobs, text, t]);
   const [activeTab, setActiveTab] = useState<"description" | "requirements" | "benefits">("description");
   const [toast, setToast] = useState<{ kind: "success" | "error"; message: string } | null>(null);
   const [isSaved, setIsSaved] = useState(false);

   useEffect(() => {
      if (job) document.title = `${job.title} – ${job.company} | JobPilot`;
   }, [job]);

   useEffect(() => {
      if (!jobSlug) {
         setFailure("missing");
         return;
      }
      let cancelled = false;
      setApiJob(null);
      setFailure(null);
      jobsApi.getBySlug(jobSlug)
         .then((data) => {
            if (!cancelled) setApiJob(data);
         })
         .catch((err: unknown) => {
            if (cancelled) return;
            console.error("Không tải được việc làm:", err);
            setFailure(err instanceof Error ? err.message : "");
         });
      return () => { cancelled = true; };
   }, [jobSlug, reloadKey]);

   useEffect(() => {
      if (!apiJob) return;
      let cancelled = false;
      jobsApi.list({ offset: 0, limit: 4 })
         .then((data) => {
            if (cancelled) return;
            setRelatedApiJobs(data.filter((j) => j.slug !== jobSlug).slice(0, 3));
         })
         .catch(() => {});
      return () => { cancelled = true; };
   }, [apiJob, jobSlug]);

   useEffect(() => {
      if (!job) return;
      const savedRaw = localStorage.getItem("jobpilot_saved_jobs");
      const saved: any[] = savedRaw ? (JSON.parse(savedRaw) ?? []).filter(Boolean) : [];
      setIsSaved(saved.some((s) => s && s.title === job.title && s.company === job.company));
   }, [job]);

   const showToast = (message: string, kind: "success" | "error" = "success") => {
      setToast({ message, kind });
      setTimeout(() => setToast(null), 2600);
   };

   const handleToggleSave = async () => {
      if (!job) return;
      const raw = localStorage.getItem("jobpilot_saved_jobs");
      const current: any[] = raw ? (JSON.parse(raw) ?? []).filter(Boolean) : [];
      const shouldSyncWithServer = Boolean(job.id && readAuthUser());

      if (isSaved) {
         if (shouldSyncWithServer) {
            try {
               const serverSavedJobs = await savedJobsApi.listMine();
               const serverItem = serverSavedJobs.find((item) => item.job?.id === job.id);
               if (serverItem) {
                  await savedJobsApi.remove(serverItem.id);
               }
            } catch (err) {
               console.error("Lỗi xóa việc làm đã lưu trên API:", err);
               showToast(
                  err instanceof Error ? t("detail.removeFailed", { message: err.message }) : t("detail.removeFailedServer"),
                  "error",
               );
               return;
            }
         }

         const updated = current.filter((s) => !(s.title === job.title && s.company === job.company));
         localStorage.setItem("jobpilot_saved_jobs", JSON.stringify(updated));
         setIsSaved(false);
         showToast(t("detail.removed"));
      } else {
         let savedRecordId: number | undefined;
         if (shouldSyncWithServer) {
            try {
               const saved = await savedJobsApi.create(job.id!);
               savedRecordId = saved.id;
            } catch (err) {
               console.error("Lỗi lưu việc làm trên API:", err);
               showToast(
                  err instanceof Error ? t("detail.saveFailed", { message: err.message }) : t("detail.saveFailedServer"),
                  "error",
               );
               return;
            }
         }

         const newItem = {
            id: savedRecordId ? `api-saved-${savedRecordId}` : (job.slug || `${job.company}-${job.title}`),
            jobId: job.id,
            title: job.title,
            company: job.company,
            place: job.city,
            salaryMin: job.salaryMin,
            salaryMax: job.salaryMax,
            type: job.jobType ?? "",
            savedAt: new Date().toISOString(),
         };
         localStorage.setItem("jobpilot_saved_jobs", JSON.stringify([newItem, ...current]));
         setIsSaved(true);
         showToast(t("detail.savedOk"));
      }
      window.dispatchEvent(new Event("jobpilot-data-updated"));
   };

   if (!job) {
      return (
         <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
            {loadError ? (
               <>
                  <p role="alert" className="text-rose-600 font-semibold">{loadError}</p>
                  <button
                     type="button"
                     onClick={() => setReloadKey((key) => key + 1)}
                     className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                     {t("detail.retry")}
                  </button>
               </>
            ) : (
               <p className="text-slate-500 font-medium">{t("detail.loading")}</p>
            )}
            <Link href="/tim-viec" className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800">
               <ArrowLeft className="w-4 h-4" /> {t("detail.back")}
            </Link>
         </div>
      );
   }

   return (
      <div className="space-y-8 max-w-[1100px] mx-auto">
         {/* Breadcrumb */}
         <nav className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Link href="/" className="hover:text-emerald-800 transition-colors">{t("detail.home")}</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
            <Link href="/tim-viec" className="hover:text-emerald-800 transition-colors">{t("detail.findJobs")}</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-slate-800 font-bold truncate max-w-[200px]">{text.title(job.title)}</span>
         </nav>

         {/* Header Card */}
         <div className="rounded-[24px] border border-slate-200/80 bg-white p-4 md:p-8 shadow-sm space-y-4 md:space-y-6">
            <div className={`flex ${job.expired ? "flex-col" : "flex-row"} md:flex-row items-start md:items-center justify-between gap-3 md:gap-6`}>
               <div className="flex items-start gap-3 md:gap-4 flex-1 min-w-0">
                  <div className="w-11 h-11 rounded-xl md:w-16 md:h-16 md:rounded-2xl border border-slate-100 flex items-center justify-center bg-slate-50 p-2 shrink-0">
                     <Building2 className="w-6 h-6 md:w-8 md:h-8 text-emerald-700" />
                  </div>
                  <div className="space-y-1.5 flex-1">
                     <div className="flex items-center gap-2 flex-wrap">
                        <h1 className="text-lg md:text-2xl font-black text-slate-900 leading-tight">
                           {text.title(job.title)}
                        </h1>
                        {job.hot && (
                           <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200/60 px-2.5 py-0.5 rounded-full">
                              <Flame className="w-3 h-3 text-amber-500 fill-amber-500" /> {t("card.hot")}
                           </span>
                        )}
                     </div>
                     <p className="text-[13px] md:text-sm font-bold text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span>{job.company}</span>
                        {job.companyUrl && (
                           <Link href={job.companyUrl} className="text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 text-xs">
                              {t("detail.viewCompany")} <ExternalLink className="w-3 h-3" />
                           </Link>
                        )}
                     </p>
                  </div>
               </div>

               {/* Actions */}
               <div className={`flex items-center gap-3 ${job.expired ? "w-full" : "shrink-0"} md:w-auto`}>
                  <button
                     onClick={handleToggleSave}
                     className={`p-2.5 md:p-3 rounded-xl border transition-all cursor-pointer ${
                        isSaved ? "bg-rose-50 border-rose-200 text-rose-600" : "border-slate-200 text-slate-500 hover:bg-slate-50"
                     }`}
                     title={isSaved ? t("detail.unsave") : t("detail.save")}
                  >
                     <Bookmark className={`w-5 h-5 ${isSaved ? "fill-rose-500" : ""}`} />
                  </button>
                  {job.expired && (
                     <span className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold border border-slate-200">
                        {t("detail.expiredNotice")}
                     </span>
                  )}
               </div>
            </div>

            {/* Quick Info Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-slate-100">
               <div className="space-y-1">
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{t("detail.salary")}</p>
                  <p className="text-sm font-extrabold text-emerald-700 flex items-center gap-1.5">
                     <Wallet className="w-4 h-4 text-emerald-700" /> {job.salary}
                  </p>
               </div>
               <div className="space-y-1">
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{t("detail.location")}</p>
                  <p className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
                     <MapPin className="w-4 h-4 text-slate-500" /> {job.place}
                  </p>
               </div>
               <div className="space-y-1">
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{t("detail.type")}</p>
                  <p className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
                     <Clock3 className="w-4 h-4 text-slate-500" /> {job.type}
                  </p>
               </div>
               <div className="space-y-1">
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{t("detail.deadline")}</p>
                  <p className={`text-sm font-bold flex items-center gap-1.5 ${job.expired ? "text-rose-600" : "text-slate-700"}`}>
                     <CalendarClock className={`w-4 h-4 ${job.expired ? "text-rose-400" : "text-slate-500"}`} />
                     {job.deadline ?? t("detail.noDeadline")}{job.expired ? t("detail.expiredSuffix") : ""}
                  </p>
               </div>
            </div>
         </div>

         {/* Content Tabs */}
         <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-8">
            <div className="lg:col-span-2 space-y-6">
               <div className="rounded-[24px] border border-slate-200/80 bg-white p-4 md:p-8 shadow-sm space-y-4 md:space-y-6">
                  {/* Tab Navigation */}
                  <div className="flex border-b border-slate-100 gap-6">
                     {[
                        { id: "description", label: t("detail.tabs.description") },
                        { id: "requirements", label: t("detail.tabs.requirements") },
                        { id: "benefits", label: t("detail.tabs.benefits") },
                     ].map((tab) => (
                        <button
                           key={tab.id}
                           onClick={() => setActiveTab(tab.id as any)}
                           className={`pb-3 text-sm font-bold transition-all border-b-2 cursor-pointer ${
                              activeTab === tab.id
                                 ? "border-emerald-600 text-emerald-700"
                                 : "border-transparent text-slate-500 hover:text-slate-600"
                           }`}
                        >
                           {tab.label}
                        </button>
                     ))}
                  </div>

                  {/* Tab Content */}
                  <div className="text-sm text-slate-700 leading-relaxed font-medium">
                     {activeTab === "description" && (
                        <div className="prose prose-slate max-w-none space-y-4">
                           <p className="whitespace-pre-line">{job.description || t("detail.noDescription")}</p>
                        </div>
                     )}
                     {activeTab === "requirements" && (
                        <div className="prose prose-slate max-w-none space-y-4">
                           <p className="whitespace-pre-line">{job.requirements || t("detail.defaultRequirements")}</p>
                        </div>
                     )}
                     {activeTab === "benefits" && (
                        <div className="prose prose-slate max-w-none space-y-4">
                           <p className="whitespace-pre-line">{job.benefits || t("detail.defaultBenefits")}</p>
                        </div>
                     )}
                  </div>
               </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
               {/* Company Info Box */}
               <div className="rounded-[24px] border border-slate-200/80 bg-white p-4 md:p-6 shadow-sm space-y-3 md:space-y-4">
                  <h3 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3">{t("detail.about")}</h3>
                  <p className={`text-xs leading-relaxed font-medium ${job.companyDescription ? "text-slate-600" : "text-slate-500 italic"}`}>
                     {job.companyDescription || t("detail.noAbout")}
                  </p>
               </div>

               {/* Related Jobs */}
               {relatedJobs.length > 0 && (
                  <div className="rounded-[24px] border border-slate-200/80 bg-white p-4 md:p-6 shadow-sm space-y-3 md:space-y-4">
                     <h3 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3">{t("detail.related")}</h3>
                     <div className="space-y-3">
                        {relatedJobs.map((rj) => (
                           <Link
                              key={rj.slug || rj.title}
                              href={`/tim-viec/${rj.slug || generateSlug(`${rj.company}-${rj.title}`)}`}
                              className="block p-3 rounded-xl border border-slate-100 hover:border-emerald-200 hover:bg-emerald-50/40 transition-all group"
                           >
                              <p className="text-xs font-bold text-slate-800 group-hover:text-emerald-800 truncate">{text.title(rj.title)}</p>
                              <p className="text-[11px] text-slate-500 font-medium">{rj.company}</p>
                              <p className="text-[11px] font-bold text-emerald-700 mt-1">{rj.salary}</p>
                           </Link>
                        ))}
                     </div>
                  </div>
               )}
            </div>
         </div>

         {/* Toast Notification */}
         {toast && (
            <div className="fixed bottom-24 left-4 right-4 z-[2000] flex justify-end animate-bounce sm:left-auto sm:right-6">
               <div className={`px-5 py-3 rounded-2xl shadow-xl text-xs font-bold text-white ${toast.kind === "success" ? "bg-emerald-700" : "bg-rose-600"}`}>
                  {toast.message}
               </div>
            </div>
         )}
      </div>
   );
}
