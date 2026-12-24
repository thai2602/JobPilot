import { useTranslations } from "next-intl";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { RefreshCw, Sparkles, Square } from "lucide-react";
import { TaskProgress, type StagedProgress } from "./progress";

const markdownComponents: Components = {
  h1: ({ children }) => <h1 className="mb-4 mt-2 border-b border-slate-200 pb-2 text-xl font-extrabold text-slate-900">{children}</h1>,
  h2: ({ children }) => <h2 className="mb-3 mt-6 text-[17px] font-extrabold text-slate-900">{children}</h2>,
  h3: ({ children }) => <h3 className="mb-2 mt-4 text-[15px] font-bold text-slate-800">{children}</h3>,
  p: ({ children }) => <p className="mb-3 text-[14px] leading-[1.8] text-slate-700">{children}</p>,
  ul: ({ children }) => <ul className="mb-3 list-disc space-y-1.5 pl-5">{children}</ul>,
  ol: ({ children }) => <ol className="mb-3 list-decimal space-y-1.5 pl-5">{children}</ol>,
  li: ({ children }) => <li className="text-[14px] leading-[1.75] text-slate-700">{children}</li>,
  strong: ({ children }) => <strong className="font-bold text-slate-900">{children}</strong>,
  em: ({ children }) => <em className="italic text-slate-600">{children}</em>,
  blockquote: ({ children }) => <blockquote className="my-3 border-l-2 border-slate-300 pl-4 italic text-slate-600">{children}</blockquote>,
  code: ({ children }) => <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[13px] text-slate-800">{children}</code>,
  hr: () => <hr className="my-5 border-slate-200" />,
};

const actionBtn = "flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3.5 py-2 text-[13px] font-bold text-slate-800 transition-colors hover:bg-slate-50";

type Props = {
  feedback: string;
  isLoading: boolean;
  isStreaming: boolean;
  progress: StagedProgress;
  /** Chấm lần đầu (lưu CV rồi mới chấm). */
  onScore: () => void;
  onRescore: () => void;
  onStop: () => void;
};

export default function AiReviewPanel({ feedback, isLoading, isStreaming, progress, onScore, onRescore, onStop }: Props) {
  const t = useTranslations("cvEditor.ai");
  const busy = isLoading || isStreaming;

  if (!busy && !feedback) {
    return (
      <div className="flex flex-col items-center gap-4 px-6 py-24 text-center">
        <p className="max-w-xs text-[14px] leading-relaxed text-slate-600">
          {t("intro")}
        </p>
        <button type="button" onClick={onScore} className={actionBtn}>
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {t("score")}
        </button>
      </div>
    );
  }

  return (
    <div className="px-4 py-4 sm:px-6">
      <div className="mb-4 flex justify-end">
        {busy ? (
          <button type="button" onClick={onStop} className={actionBtn}>
            <Square className="h-3.5 w-3.5" aria-hidden="true" />
            {t("stop")}
          </button>
        ) : (
          <button type="button" onClick={onRescore} className={actionBtn}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t("rescore")}
          </button>
        )}
      </div>
      {progress.progress > 0 && (
        <div className="mb-5">
          <TaskProgress value={progress.progress} label={progress.progress === 100 ? t("done") : t("analyzing")} />
        </div>
      )}
      {isLoading ? (
        <p className="py-10 text-center text-[14px] text-slate-500">{t("reading")}</p>
      ) : (
        <div className="ai-markdown-body">
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
            {feedback}
          </ReactMarkdown>
          {isStreaming && <span className="ml-1 inline-block h-4 w-2 animate-pulse rounded-sm bg-[#0f4c51] align-middle" />}
        </div>
      )}
    </div>
  );
}
