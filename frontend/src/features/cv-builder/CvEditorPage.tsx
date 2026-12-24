'use client';

import { useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import "./cv-builder.css";
import { CvProvider, useCvContext } from "./CvContext";
import CvEditorShell from "./CvEditorShell";
import AiReviewPanel from "./editor/AiReviewPanel";
import AppearancePanel from "./editor/AppearancePanel";
import CvForm, { type SectionId } from "./editor/CvForm";
import EditorToolbar from "./editor/EditorToolbar";
import Tabs from "./editor/Tabs";
import { useAiReview } from "./editor/useAiReview";
import { useCvDocument } from "./editor/useCvDocument";
import CvPreview from "./preview/CvPreview";

type EditTab = "content" | "design";
type ResultTab = "preview" | "ai";
/** Dưới xl chỉ đủ chỗ cho một cột, người dùng chuyển giữa hai cột này. */
type View = "edit" | "result";

function CvEditorContent() {
  const t = useTranslations("cvEditor.page");
  const { cvData, isDirty } = useCvContext();
  const doc = useCvDocument();
  const ai = useAiReview();
  const [editTab, setEditTab] = useState<EditTab>("content");
  const [resultTab, setResultTab] = useState<ResultTab>("preview");
  const [view, setView] = useState<View>("edit");
  const [openSections, setOpenSections] = useState<SectionId[]>(["info"]);
  // Tăng mỗi khi huỷ, để lần chấm đang chờ lưu CV không chạy tiếp
  const aiRunRef = useRef(0);

  const currentCvId = () => (doc.selectedCvId ? Number(doc.selectedCvId) : undefined);

  const showView = (next: View) => {
    setView(next);
    if (!window.matchMedia("(min-width: 1280px)").matches) window.scrollTo({ top: 0 });
  };

  const stopAi = () => {
    aiRunRef.current += 1;
    ai.stop();
  };

  const clearAi = () => {
    aiRunRef.current += 1;
    ai.reset();
  };

  const handleAiScore = async () => {
    const run = ++aiRunRef.current;
    setResultTab("ai");
    showView("result");
    ai.prepare();
    // Lưu trước khi chấm để AI đọc đúng nội dung mới nhất trong DB
    const saveResult = await doc.save();
    if (run !== aiRunRef.current) return;
    if (saveResult) {
      ai.score(cvData, typeof saveResult === "number" ? saveResult : currentCvId(), true);
    } else {
      ai.fail(t("saveFailedBeforeScore"));
    }
  };

  const toggleSection = (id: SectionId) =>
    setOpenSections((open) => (open.includes(id) ? open.filter((x) => x !== id) : [...open, id]));

  const handleSelectCv = (id: number) => {
    if (doc.selectCv(id)) clearAi();
  };

  const handleCreateNew = () => {
    if (!doc.createNew()) return;
    clearAi();
    setEditTab("content");
    setOpenSections(["info"]);
    setResultTab("preview");
    showView("edit");
  };

  return (
    <div className="text-slate-900">
      <h1 className="sr-only">{t("title")}</h1>

      <div className="sticky top-0 z-30 space-y-2 bg-slate-100 pb-3">
        <EditorToolbar
          savedCvs={doc.savedCvs}
          selectedCvId={doc.selectedCvId}
          onSelectCv={handleSelectCv}
          onCreateNew={handleCreateNew}
          isDirty={isDirty}
          saveStatus={doc.saveStatus}
          onSave={() => void doc.save()}
          isUploading={doc.isUploading}
          uploadPercent={doc.uploadProgress.progress}
          onUploadPdf={doc.importPdf}
          isAiBusy={ai.isBusy}
          aiPercent={ai.progress.progress}
          onAiScore={handleAiScore}
        />
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-1 xl:hidden" role="group" aria-label={t("viewGroup")}>
          {([["edit", t("edit")], ["result", t("preview")]] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => showView(id)}
              className={`rounded-lg py-2 text-[13.5px] font-bold ${view === id ? "bg-slate-900 text-white" : "text-slate-600"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-2">
        <div className={`${view === "edit" ? "block" : "hidden"} min-w-0 rounded-2xl border border-slate-200 bg-white px-4 sm:px-6 xl:block`}>
          <Tabs
            idPrefix="cv-edit"
            label={t("editTabs")}
            tabs={[{ id: "content", label: t("content") }, { id: "design", label: t("design") }]}
            value={editTab}
            onChange={setEditTab}
          />
          <div id="cv-edit-panel" role="tabpanel" aria-labelledby={`cv-edit-tab-${editTab}`}>
            {editTab === "content" ? (
              <CvForm openSections={openSections} onToggleSection={toggleSection} onSubmit={(e) => void doc.save(e)} />
            ) : (
              <AppearancePanel />
            )}
          </div>
        </div>

        <div className={`${view === "result" ? "flex" : "hidden"} min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white xl:sticky xl:top-[72px] xl:flex xl:h-[calc(var(--cv-vh)*100-84px)]`}>
          <div className="px-4 sm:px-6">
            <Tabs
              idPrefix="cv-result"
              label={t("result")}
              tabs={[{ id: "preview", label: t("preview") }, { id: "ai", label: t("aiReview"), busy: ai.isBusy }]}
              value={resultTab}
              onChange={setResultTab}
            />
          </div>
          <div id="cv-result-panel" role="tabpanel" aria-labelledby={`cv-result-tab-${resultTab}`} className="min-h-0 flex-1 xl:overflow-y-auto">
            {resultTab === "preview" ? (
              <div className="min-h-full bg-slate-50 p-3 sm:p-5">
                <div
                  className="cv-preview mx-auto min-h-[850px] max-w-[820px] overflow-x-auto border border-slate-200 bg-white shadow-sm print:border-none print:shadow-none"
                  style={{ "--cv-accent": cvData.color } as CSSProperties}
                >
                  <CvPreview cvData={cvData} />
                </div>
              </div>
            ) : (
              <AiReviewPanel
                feedback={ai.feedback}
                isLoading={ai.isLoading}
                isStreaming={ai.isStreaming}
                progress={ai.progress}
                onScore={handleAiScore}
                onRescore={() => ai.score(cvData, currentCvId())}
                onStop={stopAi}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CvEditorPage() {
  return (
    <CvProvider>
      <CvEditorShell>
        <CvEditorContent />
      </CvEditorShell>
    </CvProvider>
  );
}
