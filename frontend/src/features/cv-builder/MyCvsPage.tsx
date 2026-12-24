'use client';

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Eye, Plus, Trash2, X } from "lucide-react";
import { cvApi, type ApiUserCv } from "../../services/cvApi";
import { saveCvsToLocalStorage } from "../../utils/cv";
import { mapSavedCvToEditorData } from "./editor/cvEditorData";
import CvPreview from "./preview/CvPreview";
import ScaledPage from "./preview/ScaledPage";

const editHref = (id: number) => `/cv-cua-toi/chinh-sua/${id}`;

const primaryBtn = "inline-flex items-center justify-center gap-2 rounded-xl bg-[#0f4c51] px-5 py-2.5 text-[14px] font-bold text-white transition-colors hover:bg-[#0b3a3e]";
const iconBtn = "grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 disabled:cursor-wait disabled:opacity-50";

const formatDate = (iso: string | undefined, locale: string) =>
  (iso ? new Date(iso).toLocaleDateString(locale === "en" ? "en-GB" : "vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }) : "");
/** Lỗi không kèm thông báo: dịch lúc hiển thị để đổi ngôn ngữ vẫn đúng. */
const GENERIC_ERROR = "generic";

export default function MyCvsPage() {
  const t = useTranslations("myCvs");
  const [cvs, setCvs] = useState<ApiUserCv[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [previewCv, setPreviewCv] = useState<ApiUserCv | null>(null);

  useEffect(() => {
    cvApi.listMine()
      .then((data) => {
        setCvs(data);
        saveCvsToLocalStorage(data);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error && err.message ? err.message : GENERIC_ERROR);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (cv: ApiUserCv) => {
    if (!confirm(t("confirmDelete", { name: cv.cvName }))) return;
    setDeletingId(cv.id);
    try {
      await cvApi.remove(cv.id);
      const updated = cvs.filter((item) => item.id !== cv.id);
      setCvs(updated);
      saveCvsToLocalStorage(updated);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : t("deleteFailed"));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="rounded-[32px] bg-white px-5 py-8 shadow-sm ring-1 ring-slate-200/70 sm:px-8 md:px-12 md:py-12">
      <header className="flex flex-col gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-950">{t("title")}</h1>
          <p className="mt-2 text-[15px] text-slate-600">
            {loading || error ? t("createdList") : t("savedCount", { count: cvs.length })}
          </p>
        </div>
        <Link href="/cv-mau" className={primaryBtn}>
          <Plus className="h-4 w-4" aria-hidden="true" /> {t("createNew")}
        </Link>
      </header>

      {loading && (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" role="status">
          <span className="sr-only">{t("loading")}</span>
          {[0, 1, 2].map((i) => <div key={i} className="h-96 animate-pulse rounded-2xl bg-slate-100" />)}
        </div>
      )}

      {!loading && error && (
        <p role="alert" className="mt-8 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[14px] font-medium text-rose-700">{error === GENERIC_ERROR ? t("loadError") : error}</p>
      )}

      {!loading && !error && cvs.length === 0 && (
        <div className="py-20 text-center">
          <p className="text-[17px] font-bold text-slate-950">{t("emptyTitle")}</p>
          <p className="mt-2 text-[14px] text-slate-600">{t("emptyText")}</p>
          <Link href="/cv-mau" className={`${primaryBtn} mt-5`}>{t("browse")}</Link>
        </div>
      )}

      {!loading && !error && cvs.length > 0 && (
        <ul className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {cvs.map((cv) => (
            <CvCard
              key={cv.id}
              cv={cv}
              deleting={deletingId === cv.id}
              onPreview={() => setPreviewCv(cv)}
              onDelete={() => void handleDelete(cv)}
            />
          ))}
        </ul>
      )}

      {previewCv && <PreviewDialog cv={previewCv} onClose={() => setPreviewCv(null)} />}
    </section>
  );
}

function CvCard({ cv, deleting, onPreview, onDelete }: {
  cv: ApiUserCv;
  deleting: boolean;
  onPreview: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations("myCvs");
  const locale = useLocale();
  const data = useMemo(() => mapSavedCvToEditorData(cv), [cv]);
  const updated = cv.updatedAt && cv.updatedAt !== cv.createdAt;
  const date = formatDate(updated ? cv.updatedAt : cv.createdAt, locale);

  return (
    <li className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 transition-colors hover:border-slate-400">
      {/* Ảnh tờ CV: bấm để xem lớn; bàn phím dùng nút "Xem trước" bên dưới */}
      <div className="relative border-b border-slate-200 bg-slate-100 px-5 pt-5">
        <div className="overflow-hidden rounded-t-md border border-b-0 border-slate-200 bg-white shadow-sm">
          <ScaledPage cv={data} crop={0.62} />
        </div>
        <button type="button" tabIndex={-1} aria-hidden="true" onClick={onPreview} className="absolute inset-0 cursor-zoom-in" />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h2 className="truncate text-[15px] font-bold text-slate-950" title={cv.cvName}>{cv.cvName}</h2>
        {cv.jobTitle && <p className="mt-0.5 truncate text-[13px] text-slate-700">{cv.jobTitle}</p>}
        {date && <p className="mt-1 text-[12.5px] text-slate-500">{t(updated ? "updated" : "created", { date })}</p>}

        <div className="mt-auto flex items-center gap-1 pt-4">
          <Link href={editHref(cv.id)} className="mr-auto inline-flex h-10 items-center rounded-xl border border-slate-300 px-4 text-[13.5px] font-bold text-slate-900 transition-colors hover:bg-slate-50">
            {t("edit")}
          </Link>
          <button type="button" onClick={onPreview} aria-label={t("previewCv", { name: cv.cvName })} title={t("preview")} className={iconBtn}>
            <Eye className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={onDelete} disabled={deleting} aria-label={t("deleteCv", { name: cv.cvName })} title={t("delete")} className={iconBtn}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </li>
  );
}

function PreviewDialog({ cv, onClose }: { cv: ApiUserCv; onClose: () => void }) {
  const t = useTranslations("myCvs");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const data = useMemo(() => mapSavedCvToEditorData(cv), [cv]);

  // <dialog> có sẵn bẫy focus và đóng bằng Esc
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(event) => { if (event.target === dialogRef.current) onClose(); }}
      aria-labelledby="cv-preview-title"
      className="m-auto h-[min(92vh,1000px)] w-[min(94vw,880px)] max-w-none overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 p-0 backdrop:bg-slate-950/60"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-5">
          <h2 id="cv-preview-title" className="truncate text-base font-bold text-slate-950">{cv.cvName}</h2>
          <div className="flex shrink-0 items-center gap-2">
            <Link href={editHref(cv.id)} className={primaryBtn}>{t("edit")}</Link>
            <button type="button" onClick={onClose} aria-label={t("closePreview")} className={iconBtn}>
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3 sm:p-6">
          <div className="cv-preview mx-auto max-w-[794px] overflow-x-auto border border-slate-200 bg-white shadow-sm">
            <CvPreview cvData={data} />
          </div>
        </div>
      </div>
    </dialog>
  );
}
