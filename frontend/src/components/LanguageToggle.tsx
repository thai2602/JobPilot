'use client';

import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LOCALES, LOCALE_COOKIE, type Locale } from "../i18n/config";

/** Tên hành động, viết bằng chính ngôn ngữ sẽ chuyển sang. */
const SWITCH_LABELS: Record<Locale, string> = { vi: "Chuyển sang tiếng Việt", en: "Switch to English" };

/** Cả khung là một nút: bấm chỗ nào cũng chuyển sang ngôn ngữ còn lại, phần tô màu chỉ cho biết đang dùng ngôn ngữ nào. */
export default function LanguageToggle({ className = "" }: { className?: string }) {
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const next: Locale = locale === "vi" ? "en" : "vi";

  const toggle = () => {
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    // Dựng lại phần server với ngôn ngữ mới; dữ liệu đang nhập trên trang được giữ nguyên.
    startTransition(() => router.refresh());
  };

  return (
    <button
      type="button"
      lang={next}
      aria-label={SWITCH_LABELS[next]}
      title={SWITCH_LABELS[next]}
      disabled={pending}
      onClick={toggle}
      className={`inline-flex shrink-0 cursor-pointer rounded-full border border-slate-200 bg-white p-0.5 transition-colors hover:border-slate-300 disabled:cursor-wait ${className}`}
    >
      {LOCALES.map((code) => (
        <span
          key={code}
          aria-hidden="true"
          className={`rounded-full px-2.5 py-1 text-center text-[12px] font-bold uppercase transition-colors ${
            locale === code ? "bg-[#0f4c51] text-white" : "text-slate-600"
          }`}
        >
          {code}
        </span>
      ))}
    </button>
  );
}
