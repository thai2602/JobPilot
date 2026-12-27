'use client';

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { MessageSquare, X, Send, Bot, User, Loader2, Sparkles, Trash2, ArrowUpRight } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { repairJobLinks } from "../utils/chatMarkdown";
import remarkGfm from "remark-gfm";
import { chatApi, streamChat } from "../services/chatbotApi";
import { useChatHistory } from "../features/chatbot/useChatHistory";
import { readAuthUser, subscribeAuthUserChange, type AuthUser } from "../utils/auth";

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

const SUGGESTIONS = ["ats", "interview", "salary", "trends"] as const;
/** Lỗi không kèm thông báo từ máy chủ: lưu mã, dịch lúc hiển thị. */
const ERRORS = { "@interrupted": "interrupted", "@unreachable": "unreachable" } as const;
const isKnownError = (value: string): value is keyof typeof ERRORS => value in ERRORS;

export default function FloatingChatbot() {
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("chat");
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const isLoggedIn = Boolean(authUser);
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setAuthUser(readAuthUser());
    return subscribeAuthUserChange((user) => {
      setAuthUser(user);
      if (!user) {
        cleanupRef.current?.();
        setIsOpen(false);
        setMessages([]);
        setInput("");
        setError(null);
      }
    });
  }, []);

  useChatHistory(setMessages, isOpen && authUser ? authUser.email : null);

  // Quyết định trang nào hiển thị bong bóng
  const allowedPaths = [
    "/",
    "/tim-viec",
    "/cong-ty",
    "/tien-ich",
    "/cam-nang",
    "/cv-mau",
    "/ho-so-nguoi-dung",
  ];
  const isAllowedPath = allowedPaths.includes(pathname) ||
    pathname.startsWith("/tim-viec/") ||
    pathname.startsWith("/cong-ty/") ||
    pathname.startsWith("/cam-nang/");

  // Tự động scroll xuống dưới
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    }
  }, [messages, isOpen]);

  // Dọn dẹp stream khi đóng hoặc unmount
  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading) return;

      setError(null);
      setInput("");
      setTimeout(() => inputRef.current?.focus(), 50);

      const userMsg: Message = { id: uid(), role: "user", content: trimmed };
      const aiMsg: Message = { id: uid(), role: "assistant", content: "", isStreaming: true };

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
    cleanupRef.current?.();
    setMessages([]);
    setError(null);
    await chatApi.clearHistory().catch(() => { });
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
    ta.style.height = Math.min(ta.scrollHeight, 100) + "px";
  };

  if (!isAllowedPath) return null;

  return (
    <>
      <style>{`
        .chatbot-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .chatbot-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .chatbot-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(148, 163, 184, 0.2);
          border-radius: 99px;
        }
        .chatbot-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(148, 163, 184, 0.35);
        }
        @keyframes chatbot-pulse-ring {
          0% { transform: scale(0.95); opacity: 0.6; }
          50% { transform: scale(1.2); opacity: 0.3; }
          100% { transform: scale(1.4); opacity: 0; }
        }
        .animate-pulse-ring {
          animation: chatbot-pulse-ring 2.2s cubic-bezier(0.215, 0.61, 0.355, 1) infinite;
        }
        .chatbot-user-bubble p, 
        .chatbot-user-bubble span, 
        .chatbot-user-bubble li, 
        .chatbot-user-bubble strong,
        .chatbot-user-bubble ul,
        .chatbot-user-bubble ol,
        .chatbot-user-bubble div {
          color: #ffffff !important;
        }
      `}</style>

      {/* ── Chatbot Bubble Toggle Button ── */}
      {!isOpen && (
        <div
          className="chatbot-toggle flex items-center justify-center transition-all duration-300"
        >
          {/* Pulsing ring backdrop */}
          <div className="absolute inset-0 rounded-full bg-[#0f4c51]/20 animate-pulse-ring pointer-events-none" />

          <button
            onClick={() => {
              if (!isLoggedIn) {
                router.push("/dang-nhap?next=/chatbot");
                return;
              }
              setIsOpen(true);
            }}
            className="w-full h-full rounded-full text-white flex items-center justify-center cursor-pointer shadow-[0_10px_35px_rgba(15,76,81,0.28)] transition-all duration-300 hover:scale-105 group bg-[#0f4c51] relative overflow-hidden"
            title={t("open")}
          >
            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <MessageSquare className="w-6 h-6 group-hover:rotate-6 transition-transform duration-300" />
          </button>
        </div>
      )}

      {/* ── Chatbot Dialog Panel ── */}
      {isOpen && (
        <div
          className="chatbot-panel bg-white rounded-[24px] border border-slate-200/80 shadow-[0_20px_50px_rgba(0,0,0,0.12)] flex flex-col overflow-hidden transition-all duration-500"
        >
          {/* Header */}
          <div className="border-b border-slate-100 bg-white px-3.5 py-2 flex items-center justify-between text-slate-800 relative">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 bg-emerald-500/10 rounded-lg flex items-center justify-center border border-emerald-500/15">
                <Bot className="w-3.5 h-3.5 text-emerald-700" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-[13px] tracking-tight text-slate-800">AI Assistant</h3>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                </div>
                <p className="text-[10px] text-slate-500 font-semibold">{t("subtitle")}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {messages.length > 0 && (
                <button
                  onClick={clearHistory}
                  className="p-1 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer text-slate-500 hover:text-rose-500"
                  title={t("clear")}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer text-slate-450 hover:text-slate-700"
                title={t("close")}
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>

          {/* Message Area */}
          <div className="flex-1 overflow-y-auto px-3 py-2.5 bg-slate-50/40 space-y-2.5 chatbot-scrollbar">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center py-1 space-y-2.5 px-1">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-650 shadow-inner">
                  <Sparkles className="w-4 h-4 text-emerald-700" />
                </div>
                <div>
                  <h4 className="text-[13px] font-black text-slate-800 tracking-tight">{t("greeting")}</h4>
                  <p className="text-[10.5px] text-slate-500 max-w-[290px] mx-auto mt-0.5 leading-snug font-medium">
                    {t("intro")}
                  </p>
                </div>

                <div className="flex flex-col gap-1 w-full">
                  {SUGGESTIONS.map((key) => (
                    <button
                      key={key}
                      onClick={() => sendMessage(t(`suggestions.${key}`))}
                      className="w-full text-left text-[11px] px-2.5 py-1.5 rounded-lg border border-slate-200/60 bg-white hover:border-emerald-500/40 hover:bg-emerald-500/5 text-slate-700 transition-all duration-300 shadow-sm font-bold flex items-center justify-between group cursor-pointer"
                    >
                      <span>{t(`suggestions.${key}`)}</span>
                      <ArrowUpRight className="w-3 h-3 text-slate-500 group-hover:text-emerald-800 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-1.5 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
              >
                <div
                  className={`w-5 h-5 rounded-md flex-shrink-0 flex items-center justify-center mt-0.5 border ${msg.role === "assistant"
                    ? "bg-slate-50 border-slate-100 text-emerald-700"
                    : "bg-slate-100 border-slate-200 text-slate-500"
                    }`}
                >
                  {msg.role === "assistant" ? <Bot className="w-3 h-3" /> : <User className="w-3 h-3" />}
                </div>

                <div
                  className={`max-w-[88%] rounded-xl px-2.5 py-1.5 text-[12px] leading-snug ${msg.role === "user"
                    ? "bg-gradient-to-r from-emerald-700 to-teal-700 text-white rounded-tr-sm shadow-md shadow-emerald-500/10 chatbot-user-bubble"
                    : "bg-white border border-slate-100 text-slate-700 shadow-sm rounded-tl-sm font-medium"
                    }`}
                >
                  {msg.content || msg.failed ? (
                    <div className="chatbot-markdown-content text-inherit">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          p: ({ children }) => <p className="mb-1 last:mb-0 leading-snug">{children}</p>,
                          ul: ({ children }) => <ul className="list-disc pl-3.5 mb-1 space-y-0.5">{children}</ul>,
                          ol: ({ children }) => <ol className="list-decimal pl-3.5 mb-1 space-y-0.5">{children}</ol>,
                          li: ({ children }) => <li>{children}</li>,
                          strong: ({ children }) => <strong className="font-bold text-inherit">{children}</strong>,
                          // Link nội bộ (tin tuyển dụng) chuyển trang không tải lại, khung chat giữ nguyên
                          a: ({ href = "", children }) => {
                            const linkClass = `font-bold underline underline-offset-2 ${msg.role === "user" ? "text-white" : "text-emerald-700 hover:text-emerald-800"}`;
                            return href.startsWith("/")
                              ? <Link href={href} className={linkClass}>{children}</Link>
                              : <a href={href} target="_blank" rel="noreferrer" className={linkClass}>{children}</a>;
                          },
                          code: ({ children }) => (
                            <code className={`px-1 py-0.5 rounded text-[11px] font-mono ${msg.role === 'user' ? 'bg-white/20 text-white' : 'bg-slate-100 text-emerald-700'}`}>
                              {children}
                            </code>
                          )
                        }}
                      >
                        {repairJobLinks(msg.content || t("failed"))}
                      </ReactMarkdown>
                    </div>
                  ) : msg.isStreaming ? (
                    <span className="flex items-center gap-2 text-slate-500 py-0.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700" />
                      <span className="text-[11px] font-bold">{t("typing")}</span>
                    </span>
                  ) : null}

                  {msg.isStreaming && msg.content && (
                    <span className="inline-block w-0.5 h-3.5 bg-emerald-450 ml-0.5 animate-pulse align-middle" />
                  )}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Error Banner */}
          {error && (
            <div className="px-4 py-2.5 text-[11px] font-bold text-rose-600 bg-rose-50 border-t border-rose-100 flex justify-between items-center">
              <span>{isKnownError(error) ? t(ERRORS[error]) : error}</span>
              <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-700 font-extrabold cursor-pointer">{t("dismiss")}</button>
            </div>
          )}

          {/* Input Area */}
          <div className="px-2.5 py-2 border-t border-slate-100 bg-white">
            <div className="flex items-center gap-2.5 bg-slate-50 border border-slate-200/80 rounded-xl px-2.5 py-1.5 focus-within:border-emerald-500/50 focus-within:ring-4 focus-within:ring-emerald-500/5 focus-within:bg-white transition-all">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder={t("placeholder")}
                disabled={isLoading}
                className="flex-1 resize-none bg-transparent text-[12px] font-medium text-slate-800 placeholder:text-slate-500 !outline-none !border-none !ring-0 !shadow-none disabled:opacity-50 max-h-auto leading-normal overflow-hidden"
                style={{ height: "20px", outline: "none", border: "none", boxShadow: "none" }}
              />
              <button
                onClick={() => sendMessage(input)}
                aria-label={t("send")}
                disabled={!input.trim() || isLoading}
                className="w-6 h-6 rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center flex-shrink-0 transition-all shadow-[0_4px_12px_rgba(47,125,131,0.2)] cursor-pointer active:scale-95"
              >
                {isLoading ? (
                  <Loader2 className="w-3 h-3 text-white animate-spin" />
                ) : (
                  <Send className="w-3 h-3 text-white" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
