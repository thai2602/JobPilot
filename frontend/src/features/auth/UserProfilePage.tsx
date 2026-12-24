'use client';

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { type ChangeEvent, type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
   Download, LogOut, Mail, MapPin, Pencil, Save, Trash2, Upload, UserRound, X,
} from "lucide-react";
import {
   logoutByUser, readAuthSessionInfo, readAuthUser, subscribeAuthUserChange,
   updateAuthUser, type AuthSessionInfo, type AuthUser,
} from "../../utils/auth";
import { cvApi } from "../../services/cvApi";
import { savedJobsApi } from "../../services/savedJobsApi";
import { userApi } from "../../services/userApi";

const hometownOptions = [
   "An Giang", "Bắc Ninh", "Cà Mau", "Cần Thơ", "Cao Bằng", "Đà Nẵng", "Đắk Lắk",
   "Điện Biên", "Đồng Nai", "Đồng Tháp", "Gia Lai", "Hà Nội", "Hà Tĩnh", "Hải Phòng",
   "Hưng Yên", "Khánh Hòa", "Lai Châu", "Lâm Đồng", "Lạng Sơn", "Lào Cai", "Nghệ An",
   "Ninh Bình", "Phú Thọ", "Quảng Ngãi", "Quảng Ninh", "Quảng Trị", "Sóc Trăng", "Sơn La",
   "Tây Ninh", "Thái Nguyên", "Thanh Hóa", "TP Hồ Chí Minh", "Tuyên Quang", "Vĩnh Long",
];

const FEEDBACK_KEYS = [
   "readImage", "badImage", "noCanvas", "processImage", "imageType", "imageSize", "imageReady",
   "nameLength", "phoneFormat", "ageRange", "saved", "sessionExpired", "saveFailed", "exported", "cleared",
] as const;
type FeedbackKey = (typeof FEEDBACK_KEYS)[number];
const toFeedbackKey = (error: unknown): FeedbackKey =>
   error instanceof Error && (FEEDBACK_KEYS as readonly string[]).includes(error.message) ? (error.message as FeedbackKey) : "processImage";

// Lưu khoá thay vì câu chữ, để đổi ngôn ngữ thì thông báo đang hiện cũng đổi theo
type Feedback = { kind: "success" | "error" | "info"; key: FeedbackKey } | null;
const GENDERS = ["Nam", "Nữ", "Khác"] as const;
/** Giới tính lưu bằng tiếng Việt; đây là khoá bản dịch để hiển thị. */
const GENDER_KEYS = { "Nam": "male", "Nữ": "female", "Khác": "other" } as const;
type ProfileForm = {
   name: string;
   avatarDataUrl: string;
   phone: string;
   hometown: string;
   gender: "Nam" | "Nữ" | "Khác" | "";
   age: string;
};

const emptyForm: ProfileForm = { name: "", avatarDataUrl: "", phone: "", hometown: "", gender: "", age: "" };
const toForm = (user: AuthUser): ProfileForm => ({
   name: user.name ?? "",
   avatarDataUrl: user.avatarDataUrl ?? "",
   phone: user.phone ?? "",
   hometown: user.hometown ?? "",
   gender: user.gender ?? "",
   age: user.age ? String(user.age) : "",
});

const readStoredList = (key: string): unknown[] => {
   try {
      const value = localStorage.getItem(key);
      if (!value) return [];
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
   } catch {
      return [];
   }
};

const readAccountCounts = () => ({
   cvs: readStoredList("jobpilot.my-cvs").length,
   savedJobs: readStoredList("jobpilot_saved_jobs").length,
});

/** null khi không có hoặc không đọc được ngày. */
const toDate = (date?: Date | string) => {
   if (!date) return null;
   const parsed = date instanceof Date ? date : new Date(date);
   return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const resizeAvatar =(file: File): Promise<string> =>
   new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("readImage"));
      reader.onload = () => {
         const image = new Image();
         image.onerror = () => reject(new Error("badImage"));
         image.onload = () => {
            const maxSize = 512;
            const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(image.width * scale));
            canvas.height = Math.max(1, Math.round(image.height * scale));
            const context = canvas.getContext("2d");
            if (!context) {
               reject(new Error("noCanvas"));
               return;
            }
            context.drawImage(image, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL("image/webp", 0.82));
         };
         image.src = String(reader.result);
      };
      reader.readAsDataURL(file);
   });

export default function UserProfilePage() {
   const router = useRouter();
   const t = useTranslations("profile");
   const dateLocale = useLocale() === "en" ? "en-GB" : "vi-VN";
   const formatDateTime = (date?: Date | string) =>
      toDate(date)?.toLocaleString(dateLocale, { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) ?? t("unknown");
   const formatDate = (date: string) => toDate(date)?.toLocaleDateString(dateLocale) ?? t("unknown");
   const avatarInputRef = useRef<HTMLInputElement>(null);
   const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
   const [form, setForm] = useState<ProfileForm>(emptyForm);
   const [initialForm, setInitialForm] = useState<ProfileForm>(emptyForm);
   const [sessionInfo, setSessionInfo] = useState<AuthSessionInfo>({ hasToken: false, isValid: false, isExpired: false });
   const [isHydrated, setIsHydrated] = useState(false);
   const [isEditing, setIsEditing] = useState(false);
   const [isProcessingAvatar, setIsProcessingAvatar] = useState(false);
   const [feedback, setFeedback] = useState<Feedback>(null);
   const [counts, setCounts] = useState({ cvs: 0, savedJobs: 0 });
   // Ngày tạo tài khoản lấy từ server; undefined = đang tải, null = không lấy được
   const [joinedAt, setJoinedAt] = useState<string | null | undefined>(undefined);

   const hydrate = (user: AuthUser | null) => {
      setCurrentUser(user);
      if (user) {
         const nextForm = toForm(user);
         setForm(nextForm);
         setInitialForm(nextForm);
         setSessionInfo(readAuthSessionInfo());
         setCounts(readAccountCounts());
      } else {
         setForm(emptyForm);
         setInitialForm(emptyForm);
         setSessionInfo({ hasToken: false, isValid: false, isExpired: false });
         setCounts({ cvs: 0, savedJobs: 0 });
      }
   };

   useEffect(() => {
      hydrate(readAuthUser());
      setIsHydrated(true);
      const unsubscribeAuth = subscribeAuthUserChange(hydrate);
      const syncCounts = () => setCounts(readAccountCounts());
      window.addEventListener("jobpilot-data-updated", syncCounts);
      window.addEventListener("storage", syncCounts);
      return () => {
         unsubscribeAuth();
         window.removeEventListener("jobpilot-data-updated", syncCounts);
         window.removeEventListener("storage", syncCounts);
      };
   }, []);

   // Số liệu và ngày tham gia lấy từ server; localStorage chỉ là giá trị tạm trong lúc chờ
   useEffect(() => {
      if (!currentUser) return;
      let cancelled = false;
      userApi.getMe()
         .then((me) => { if (!cancelled) setJoinedAt(me.createdAt ?? null); })
         .catch(() => { if (!cancelled) setJoinedAt(null); });
      Promise.allSettled([cvApi.listMine(), savedJobsApi.listMine()])
         .then(([cvs, savedJobs]) => {
            if (cancelled) return;
            setCounts((local) => ({
               cvs: cvs.status === "fulfilled" ? cvs.value.length : local.cvs,
               savedJobs: savedJobs.status === "fulfilled" ? savedJobs.value.length : local.savedJobs,
            }));
         });
      return () => { cancelled = true; };
   }, [currentUser?.email]);

   const isDirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(initialForm), [form, initialForm]);

   useEffect(() => {
      if (!isDirty) return;
      const warnBeforeUnload = (event: BeforeUnloadEvent) => {
         event.preventDefault();
         event.returnValue = "";
      };
      window.addEventListener("beforeunload", warnBeforeUnload);
      return () => window.removeEventListener("beforeunload", warnBeforeUnload);
   }, [isDirty]);

   const profileCompletion = useMemo(() => {
      if (!currentUser) return 0;
      const values = [form.name, currentUser.email, form.avatarDataUrl, form.phone, form.hometown, form.gender, form.age];
      return Math.round((values.filter((value) => String(value).trim()).length / values.length) * 100);
   }, [currentUser, form]);

   const userInitial = form.name.trim().charAt(0).toUpperCase() || "U";
   const updateField = <TField extends keyof ProfileForm>(field: TField, value: ProfileForm[TField]) => {
      setForm((current) => ({ ...current, [field]: value }));
      setFeedback(null);
   };

   const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
         setFeedback({ kind: "error", key: "imageType" });
         return;
      }
      if (file.size > 5 * 1024 * 1024) {
         setFeedback({ kind: "error", key: "imageSize" });
         return;
      }
      setIsProcessingAvatar(true);
      try {
         updateField("avatarDataUrl", await resizeAvatar(file));
         setFeedback({ kind: "info", key: "imageReady" });
      } catch (error) {
         setFeedback({ kind: "error", key: toFeedbackKey(error) });
      } finally {
         setIsProcessingAvatar(false);
      }
   };

   const handleSaveProfile = (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!currentUser) return;
      const normalizedName = form.name.trim().replace(/\s+/g, " ");
      if (normalizedName.length < 2 || normalizedName.length > 80) {
         setFeedback({ kind: "error", key: "nameLength" });
         return;
      }
      const normalizedPhone = form.phone.replace(/[\s.-]/g, "");
      if (normalizedPhone && !/^(?:\+84|0)\d{9,10}$/.test(normalizedPhone)) {
         setFeedback({ kind: "error", key: "phoneFormat" });
         return;
      }
      const parsedAge = form.age ? Number(form.age) : undefined;
      if (parsedAge !== undefined && (!Number.isInteger(parsedAge) || parsedAge < 16 || parsedAge > 80)) {
         setFeedback({ kind: "error", key: "ageRange" });
         return;
      }
      const nextForm: ProfileForm = {
         ...form, name: normalizedName, phone: normalizedPhone, age: parsedAge ? String(parsedAge) : "",
      };
      try {
         const wasUpdated = updateAuthUser({
            name: nextForm.name,
            avatarDataUrl: nextForm.avatarDataUrl || undefined,
            phone: nextForm.phone || undefined,
            hometown: nextForm.hometown || undefined,
            gender: nextForm.gender || undefined,
            age: parsedAge,
            profileUpdatedAt: new Date().toISOString(),
         });
         if (!wasUpdated) throw new Error("sessionExpired");
         setForm(nextForm);
         setInitialForm(nextForm);
         setIsEditing(false);
         setFeedback({ kind: "success", key: "saved" });
      } catch (error) {
         setFeedback({
            kind: "error",
            key: error instanceof Error && error.message === "sessionExpired" ? "sessionExpired" : "saveFailed",
         });
      }
   };

   const handleCancelEdit = () => {
      setForm(initialForm);
      setIsEditing(false);
      setFeedback(null);
   };

   const handleExportData = () => {
      if (!currentUser) return;
      const exportPayload = {
         exportedAt: new Date().toISOString(),
         profile: currentUser,
         savedJobs: readStoredList("jobpilot_saved_jobs"),
         cvs: readStoredList("jobpilot.my-cvs"),
      };
      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${t("exportName")}-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setFeedback({ kind: "success", key: "exported" });
   };

   const handleClearDeviceData = () => {
      const confirmed = window.confirm(t("confirmClear"));
      if (!confirmed) return;
      localStorage.removeItem("jobpilot.my-cvs");
      localStorage.removeItem("jobpilot_saved_jobs");
      window.dispatchEvent(new Event("jobpilot-data-updated"));
      setCounts({ cvs: 0, savedJobs: 0 });
      setFeedback({ kind: "success", key: "cleared" });
   };

   const handleLogout = () => {
      if (isDirty && !window.confirm(t("confirmLogout"))) return;
      logoutByUser();
      router.replace("/dang-nhap");
   };

   const inputClass = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-900/5 disabled:border-transparent disabled:bg-transparent disabled:px-0 disabled:text-slate-700";
   const cardClass = "rounded-2xl border border-slate-200 bg-white";

   if (!isHydrated) {
      return (
         <section aria-label={t("loading")} className="mx-auto max-w-6xl animate-pulse space-y-5">
            <div className="h-72 rounded-2xl bg-slate-100" />
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
               <div className="h-80 rounded-2xl bg-slate-100" />
               <div className="h-80 rounded-2xl bg-slate-100" />
            </div>
         </section>
      );
   }

   if (!currentUser) {
      return (
         <section className={`mx-auto max-w-xl p-8 text-center ${cardClass}`}>
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-600"><UserRound className="h-6 w-6" /></div>
            <h1 className="mt-4 text-xl font-bold text-slate-900">{t("guestTitle")}</h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">{t("guestText")}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
               <Link href="/dang-nhap?next=/ho-so-nguoi-dung" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">{t("signIn")}</Link>
               <Link href="/dang-ky" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">{t("register")}</Link>
            </div>
         </section>
      );
   }

   const feedbackClass = feedback?.kind === "error"
      ? "border-rose-200 bg-rose-50 text-rose-700"
      : "border-slate-200 bg-slate-50 text-slate-700";

   const stats = [
      { label: t("stats.cvs"), value: String(counts.cvs), href: "/cv-cua-toi" },
      { label: t("stats.savedJobs"), value: String(counts.savedJobs), href: "/viec-lam-da-luu" },
      { label: t("stats.completion"), value: `${profileCompletion}%` },
      { label: t("stats.joined"), value: joinedAt === undefined ? "…" : joinedAt ? formatDate(joinedAt) : "—" },
   ];

   const avatar = (size: string, text: string) => form.avatarDataUrl
      ? <img src={form.avatarDataUrl} alt={t("avatarAlt", { name: form.name })} className={`${size} rounded-full object-cover`} />
      : <div className={`${size} grid place-items-center rounded-full bg-slate-100 font-bold text-slate-600 ${text}`}>{userInitial}</div>;

   return (
      <section className="mx-auto max-w-6xl space-y-5">
         {/* Thẻ hồ sơ: ảnh bìa trung tính, ảnh đại diện đè lên mép, số liệu bên dưới */}
         <div className={`overflow-hidden ${cardClass}`}>
            <div className="h-28 bg-gradient-to-r from-slate-100 via-slate-50 to-slate-200 md:h-36" aria-hidden="true" />
            <div className="px-5 pb-5 md:px-8">
               <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:gap-5">
                     <div className="-mt-12 shrink-0 rounded-full border-4 border-white bg-white md:-mt-14">
                        {avatar("h-24 w-24 md:h-28 md:w-28", "text-3xl")}
                     </div>
                     <div className="min-w-0 pb-1">
                        <h1 className="truncate text-xl font-bold text-slate-900 md:text-2xl">{form.name}</h1>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-slate-500">
                           <span className="inline-flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" />{currentUser.email}</span>
                           {form.hometown && <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{form.hometown}</span>}
                        </div>
                     </div>
                  </div>
                  {!isEditing && (
                     <button type="button" onClick={() => setIsEditing(true)} className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                        <Pencil className="h-4 w-4" />{t("editProfile")}
                     </button>
                  )}
               </div>

               <dl className="mt-6 grid grid-cols-2 border-t border-slate-100 pt-5 md:grid-cols-4">
                  {stats.map(({ label, value, href }, index) => {
                     const body = (
                        <>
                           <dt className="mt-1 text-xs text-slate-500">{label}</dt>
                           <dd className="text-xl font-semibold text-slate-900">{value}</dd>
                        </>
                     );
                     const cellClass = `flex flex-col-reverse items-center py-2 text-center ${index % 2 === 1 ? "border-l border-slate-100" : ""} ${index === 2 ? "md:border-l" : ""}`;
                     return href
                        ? <Link key={label} href={href} className={`${cellClass} rounded-lg hover:bg-slate-50`}>{body}</Link>
                        : <div key={label} className={cellClass}>{body}</div>;
                  })}
               </dl>
            </div>
         </div>

         {feedback && (
            <div role={feedback.kind === "error" ? "alert" : "status"} aria-live="polite" className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${feedbackClass}`}>
               <span>{t(`feedback.${feedback.key}`)}</span>
               <button type="button" onClick={() => setFeedback(null)} aria-label={t("dismiss")}><X className="h-4 w-4" /></button>
            </div>
         )}

         <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
            <form onSubmit={handleSaveProfile} className={`self-start p-5 md:p-6 ${cardClass}`}>
               <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-base font-semibold text-slate-900">{t("personal")}</h2>
                  {isEditing && (
                     <div className="flex gap-2">
                        <button type="button" onClick={handleCancelEdit} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50">{t("cancel")}</button>
                        <button type="submit" disabled={!isDirty || isProcessingAvatar} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"><Save className="h-4 w-4" />{t("saveChanges")}</button>
                     </div>
                  )}
               </div>
               <p className="mt-1 text-[13px] text-slate-500">{t("localOnly")}</p>

               {isEditing && (
                  <div className="mt-5 flex flex-wrap items-center gap-4 rounded-xl border border-slate-100 p-3">
                     {avatar("h-12 w-12", "text-lg")}
                     <p className="min-w-0 flex-1 text-xs leading-5 text-slate-500">{t("avatarHint")}</p>
                     <input ref={avatarInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatarChange} />
                     <div className="flex gap-2">
                        <button type="button" disabled={isProcessingAvatar} onClick={() => avatarInputRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"><Upload className="h-3.5 w-3.5" />{isProcessingAvatar ? t("processing") : t("changePhoto")}</button>
                        {form.avatarDataUrl && <button type="button" onClick={() => updateField("avatarDataUrl", "")} className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-rose-600" aria-label={t("removePhoto")}><Trash2 className="h-3.5 w-3.5" /></button>}
                     </div>
                  </div>
               )}

               <fieldset disabled={!isEditing} className="mt-4 divide-y divide-slate-100">
                  {([
                     [t("fields.name"), <input key="name" name="name" autoComplete="name" required value={form.name} onChange={(event) => updateField("name", event.target.value)} maxLength={80} className={inputClass} />],
                     [t("fields.email"), <span key="email" className="block py-2 text-sm text-slate-500">{currentUser.email} <span className="text-xs text-slate-400">{t("emailLocked")}</span></span>],
                     [t("fields.phone"), <input key="phone" name="phone" autoComplete="tel" type="tel" value={form.phone} onChange={(event) => updateField("phone", event.target.value)} placeholder={isEditing ? t("phonePlaceholder") : t("notSet")} className={inputClass} />],
                     [t("fields.hometown"), <select key="hometown" name="hometown" value={form.hometown} onChange={(event) => updateField("hometown", event.target.value)} className={`${inputClass} disabled:appearance-none`}><option value="">{t("notSet")}</option>{hometownOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select>],
                     [t("fields.gender"), <select key="gender" name="gender" value={form.gender} onChange={(event) => updateField("gender", event.target.value as ProfileForm["gender"])} className={`${inputClass} disabled:appearance-none`}><option value="">{t("notSet")}</option>{GENDERS.map((value) => <option key={value} value={value}>{t(`genders.${GENDER_KEYS[value]}`)}</option>)}</select>],
                     [t("fields.age"), <input key="age" name="age" autoComplete="off" type="number" min={16} max={80} value={form.age} onChange={(event) => updateField("age", event.target.value)} placeholder={t("notSet")} className={inputClass} />],
                  ] as const).map(([label, control]) => (
                     <label key={label} className="grid items-center gap-1 py-1.5 sm:grid-cols-[160px_1fr] sm:gap-4">
                        <span className="text-[13px] text-slate-500">{label}</span>
                        {control}
                     </label>
                  ))}
               </fieldset>
            </form>

            <div className="space-y-5">
               <div className={`p-5 ${cardClass}`}>
                  <h2 className="text-base font-semibold text-slate-900">{t("accountTitle")}</h2>
                  <dl className="mt-4 divide-y divide-slate-100 text-[13px]">
                     {[
                        [t("account.status"), <span key="s" className="inline-flex items-center gap-1.5 text-slate-800"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{t("account.active")}</span>],
                        [t("account.provider"), currentUser.authProvider === "GOOGLE" ? "Google" : t("account.emailPassword")],
                        [t("account.lastLogin"), formatDateTime(currentUser.lastLoginAt)],
                        ...(sessionInfo.expiresAt ? [[t("account.expiresAt"), formatDateTime(sessionInfo.expiresAt)]] : []),
                        [t("account.password"), <span key="p" className="text-slate-400">{t("account.passwordSoon")}</span>],
                     ].map(([label, value]) => (
                        <div key={String(label)} className="flex justify-between gap-4 py-2.5">
                           <dt className="shrink-0 text-slate-500">{label}</dt>
                           <dd className="text-right text-slate-800">{value}</dd>
                        </div>
                     ))}
                  </dl>
               </div>

               <div className={`p-5 ${cardClass}`}>
                  <h2 className="text-base font-semibold text-slate-900">{t("deviceData")}</h2>
                  <div className="mt-3 divide-y divide-slate-100 text-[13px]">
                     <button type="button" onClick={handleExportData} className="flex w-full items-center justify-between py-2.5 text-left text-slate-700 hover:text-slate-900">
                        <span className="inline-flex items-center gap-2"><Download className="h-4 w-4 text-slate-400" />{t("exportData")}</span>
                        <span className="text-xs text-slate-400">.json</span>
                     </button>
                     <button type="button" onClick={handleClearDeviceData} className="flex w-full items-center gap-2 py-2.5 text-left text-slate-700 hover:text-slate-900">
                        <Trash2 className="h-4 w-4 text-slate-400" />{t("clearData")}
                     </button>
                     <button type="button" onClick={handleLogout} className="flex w-full items-center gap-2 py-2.5 text-left text-rose-600 hover:text-rose-700">
                        <LogOut className="h-4 w-4" />{t("logoutHere")}
                     </button>
                  </div>
               </div>
            </div>
         </div>
      </section>
   );
}
