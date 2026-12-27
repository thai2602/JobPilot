'use client';

import { useState, useRef, useEffect, useCallback } from "react";
import { Bot, Send, Trash2, User, Loader2, Sparkles, X } from "lucide-react";
import { chatApi, streamChat } from "../../services/chatbotApi";
import { useChatHistory } from "./useChatHistory";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { readAuthUser } from "../../utils/auth";
import { repairJobLinks } from "../../utils/chatMarkdown";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
  failed?: boolean;
}

function uid() {
  return Math.random().toString(36).slice(2);
}

const SUGGESTIONS = ["ats", "skills", "summary", "java", "strengths"] as const;
/** Lỗi không kèm thông báo từ máy chủ: lưu mã, dịch lúc hiển thị. */
const ERRORS = { "@interrupted": "interrupted", "@unreachable": "unreachable" } as const;
const isKnownError = (value: string): value is keyof typeof ERRORS => value in ERRORS;

const LINK_CLASS = "font-semibold underline underline-offset-2 text-emerald-700 hover:text-emerald-800";

// Link mở tab mới vì hội thoại của trang này chỉ nằm trong state, rời trang là mất.
const markdownComponents: Components = {
  p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="list-disc pl-5 mb-2 last:mb-0 space-y-1">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal pl-5 mb-2 last:mb-0 space-y-1">{children}</ol>,
  a: ({ href = "", children }) =>
    href.startsWith("/")
      ? <Link href={href} target="_blank" className={LINK_CLASS}>{children}</Link>
      : <a href={href} target="_blank" rel="noreferrer" className={LINK_CLASS}>{children}</a>,
  code: ({ children }) => <code className="px-1 py-0.5 rounded bg-slate-100 text-emerald-700 text-xs font-mono">{children}</code>,
};

export default function ChatbotPage() {
  const router = useRouter();
  const t = useTranslations("chatPage");
  const chat = useTranslations("chat");
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    const u = readAuthUser();
    if (!u) {
      router.replace("/dang-nhap?next=/chatbot");
    } else {
      setCurrentUser(u);
    }
  }, [router]);

  const [messages, setMessages]   = useState<Message[]>([]);
  const [input, setInput]         = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError]         = useState<string | null>(null);

  const bottomRef  = useRef<HTMLDivElement>(null);
  const inputRef   = useRef<HTMLTextAreaElement>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    // "nearest": chỉ cuộn khung tin nhắn, không kéo cả trang xuống footer
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages]);

  useEffect(() => () => cleanupRef.current?.(), []);

  useChatHistory(setMessages, currentUser ? String(currentUser.email) : null);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading) return;

      setError(null);
      setInput("");
      inputRef.current?.focus();

      const userMsg: Message = { id: uid(), role: "user", content: trimmed };
      const aiMsg:   Message = { id: uid(), role: "assistant", content: "", isStreaming: true };

      setMessages(prev => [...prev, userMsg, aiMsg]);
      setIsLoading(true);

      if (cleanupRef.current) {
        cleanupRef.current();
      }

      try {
        const cleanup = streamChat(
          trimmed,
          (token) => {
            setMessages(prev =>
              prev.map(m =>
                m.id === aiMsg.id
                  ? { ...m, content: m.content + token }
                  : m
              )
            );
          },
          () => {
            setMessages(prev =>
              prev.map(m =>
                m.id === aiMsg.id ? { ...m, isStreaming: false } : m
              )
            );
            setIsLoading(false);
            cleanupRef.current = null;
          },
          (err) => {
            setError(err || "@interrupted");
            setMessages(prev =>
              prev.map(m =>
                m.id === aiMsg.id
                  ? { ...m, failed: true, isStreaming: false }
                  : m
              )
            );
            setIsLoading(false);
            cleanupRef.current = null;
          },
        );

        cleanupRef.current = cleanup;
      } catch (err) {
        setError("@unreachable");
        setIsLoading(false);
      }
    },
    [isLoading]
  );

  const clearHistory = async () => {
    if (cleanupRef.current) {
      cleanupRef.current();
    }
    setMessages([]);
    setError(null);
    await chatApi.clearHistory().catch(() => {});
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const ta = e.target;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 160) + "px";
  };

  if (!currentUser) return null;

  return (
    <div className="flex flex-col h-[calc(100vh-80px)] max-w-4xl mx-auto">
      {/* ── Header ── */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-semibold text-slate-800 text-base leading-tight">
              CV Assistant
            </h1>
            <p className="text-xs text-slate-500">{t("subtitle")}</p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            onClick={clearHistory}
            title={t("clearTitle")}
            className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-rose-500 transition-colors px-3 py-1.5 rounded-lg hover:bg-rose-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t("clear")}
          </button>
        )}
      </div>

      {/* ── Message list ── */}
      <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-6 text-center pb-8">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-200">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-slate-700 mb-1">
                {t("greeting")}
              </h2>
              <p className="text-sm text-slate-500 max-w-sm">
                {t("intro")}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 justify-center max-w-lg">
              {SUGGESTIONS.map((key) => (
                <button
                  key={key}
                  onClick={() => sendMessage(t(`suggestions.${key}`))}
                  className="text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 text-slate-600 transition-all duration-200 shadow-sm"
                >
                  {t(`suggestions.${key}`)}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
          >
            <div
              className={`w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center mt-0.5 ${
                msg.role === "assistant"
                  ? "bg-gradient-to-br from-emerald-500 to-teal-600 shadow-sm"
                  : "bg-slate-800"
              }`}
            >
              {msg.role === "assistant"
                ? <Bot className="w-4 h-4 text-white" />
                : <User className="w-4 h-4 text-white" />}
            </div>

            <div
              className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-slate-800 text-white rounded-tr-sm"
                  : "bg-white border border-slate-100 text-slate-700 shadow-sm rounded-tl-sm"
              }`}
            >
              {msg.content || msg.failed
                ? msg.role === "assistant"
                  ? <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>{repairJobLinks(msg.content || chat("failed"))}</ReactMarkdown>
                  : <span className="whitespace-pre-wrap">{msg.content}</span>
                : msg.isStreaming
                  ? <span className="flex items-center gap-1.5 text-slate-500">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span className="text-xs">{t("working")}</span>
                    </span>
                  : null}

              {msg.isStreaming && msg.content && (
                <span className="inline-block w-0.5 h-4 bg-emerald-500 ml-0.5 animate-pulse align-middle" />
              )}
            </div>
          </div>
        ))}

        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="flex items-center justify-between text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5 mb-2">
          <span>{isKnownError(error) ? chat(ERRORS[error]) : error}</span>
          <button onClick={() => setError(null)}><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      <div className="border-t border-slate-100 pt-3">
        <div className="flex items-end gap-2 bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-sm focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-500/10 transition-all">
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={t("placeholder")}
            disabled={isLoading}
            className="flex-1 resize-none bg-transparent text-sm text-slate-700 placeholder:text-slate-500 placeholder:truncate outline-none disabled:opacity-50 max-h-40 leading-relaxed"
            style={{ height: "24px" }}
          />
          <button
            onClick={() => sendMessage(input)}
            aria-label={chat("send")}
            disabled={!input.trim() || isLoading}
            className="w-8 h-8 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center flex-shrink-0 transition-colors shadow-sm"
          >
            {isLoading
              ? <Loader2 className="w-4 h-4 text-white animate-spin" />
              : <Send className="w-4 h-4 text-white" />}
          </button>
        </div>
        <p className="text-center text-[11px] text-slate-500 mt-2">
          {t("disclaimer")}
        </p>
      </div>
    </div>
  );
}
