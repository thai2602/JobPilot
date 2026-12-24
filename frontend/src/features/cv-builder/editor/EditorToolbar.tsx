import { useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, Save, Sparkles, Upload } from "lucide-react";
import type { ApiUserCv } from "../../../services/cvApi";
import type { SaveStatus } from "./useCvDocument";

const NEW_CV = "new";

type Props = {
  savedCvs: ApiUserCv[];
  selectedCvId: number | "";
  onSelectCv: (id: number) => void;
  onCreateNew: () => void;
  isDirty: boolean;
  saveStatus: SaveStatus;
  onSave: () => void;
  isUploading: boolean;
  uploadPercent: number;
  onUploadPdf: (file: File) => void;
  isAiBusy: boolean;
  aiPercent: number;
  onAiScore: () => void;
};

const ghostBtn = "flex h-10 cursor-pointer items-center gap-2 rounded-xl px-3 text-[13.5px] font-bold text-slate-800 transition-colors hover:bg-slate-100 disabled:cursor-wait disabled:opacity-50";

/** Thanh công cụ dính trên cùng: chọn CV, trạng thái, nhập PDF, AI chấm điểm, lưu. */
export default function EditorToolbar(props: Props) {
  const { savedCvs, selectedCvId, isDirty, saveStatus, uploadPercent, aiPercent } = props;
  const fileRef = useRef<HTMLInputElement>(null);
  const t = useTranslations("cvEditor.toolbar");
  const dateLocale = useLocale() === "en" ? "en-GB" : "vi-VN";

  const task = uploadPercent > 0
    ? { percent: uploadPercent, label: uploadPercent === 100 ? t("pdfDone") : t("pdfReading") }
    : aiPercent > 0
      ? { percent: aiPercent, label: aiPercent === 100 ? t("aiDone") : t("aiRunning") }
      : null;

  const status = task
    ? `${task.label}${task.percent < 100 ? ` ${Math.round(task.percent)}%` : ""}`
    : saveStatus === "saving" ? t("saving")
      : saveStatus === "error" ? t("saveFailed")
        : isDirty ? t("unsaved")
          : saveStatus === "success" || selectedCvId ? t("saved") : "";

  return (
    <div className="relative flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-slate-200 bg-white px-3 py-2.5">
      <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
        <select
          aria-label={t("select")}
          value={selectedCvId}
          onChange={(e) => {
            if (e.target.value === NEW_CV) props.onCreateNew();
            else if (e.target.value) props.onSelectCv(Number(e.target.value));
          }}
          className="h-10 w-full cursor-pointer appearance-none truncate rounded-xl border border-slate-300 bg-white pl-3 pr-9 text-[14px] font-bold text-slate-900 shadow-sm outline-none transition-colors hover:border-slate-400 hover:bg-slate-50 focus:border-[#0f4c51] focus:ring-2 focus:ring-[#0f4c51]/15"
        >
          {selectedCvId === "" && <option value="">{t("unsavedCv")}</option>}
          {savedCvs.map((cv) => (
            <option key={cv.id} value={cv.id}>
              {cv.cvName || cv.fullName || t("untitled")}{cv.createdAt ? ` (${new Date(cv.createdAt).toLocaleDateString(dateLocale)})` : ""}
            </option>
          ))}
          <option value={NEW_CV}>{t("newCv")}</option>
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-700" aria-hidden="true" />
      </div>

      {/* Màn hẹp chỉ hiện khi đang chạy tác vụ hoặc lỗi; "chưa lưu" là chấm trên nút Lưu */}
      <span className={`text-[13px] font-medium ${task || saveStatus === "error" ? "" : "hidden sm:inline"} ${!task && saveStatus === "error" ? "text-rose-600" : "text-slate-500"}`}>{status}</span>
      <span className="sr-only" role="status" aria-live="polite">{saveStatus === "idle" ? "" : t(`announce.${saveStatus}`)}</span>

      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <button type="button" className={ghostBtn} disabled={props.isUploading} onClick={() => fileRef.current?.click()} aria-label={t("importLabel")}>
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">{t("import")}</span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            // Xoá giá trị để chọn lại cùng một file vẫn kích hoạt onChange
            e.target.value = "";
            if (file) props.onUploadPdf(file);
          }}
        />
        <button type="button" className={`${ghostBtn} border border-slate-300`} disabled={props.isAiBusy} onClick={props.onAiScore} aria-label={t("scoreLabel")}>
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">{t("score")}</span>
        </button>
        <button
          type="button"
          onClick={props.onSave}
          disabled={saveStatus === "saving"}
          aria-label={t("saveLabel")}
          className="relative flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-[#0f4c51] px-3 sm:px-5 text-[13.5px] font-bold text-white transition-colors hover:bg-[#0b3a3e] disabled:cursor-wait disabled:opacity-70"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">{t("save")}</span>
          {isDirty && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-slate-900 sm:hidden" aria-hidden="true" />}
        </button>
      </div>

      {task && (
        <div
          role="progressbar"
          aria-label={task.label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(task.percent)}
          className="absolute inset-x-4 bottom-0 h-0.5 overflow-hidden rounded-full bg-slate-100"
        >
          <div className="h-full bg-[#0f4c51] transition-[width] duration-300" style={{ width: `${task.percent}%` }} />
        </div>
      )}
    </div>
  );
}
