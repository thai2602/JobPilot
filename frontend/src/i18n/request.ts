import { getRequestConfig } from "next-intl/server";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, type Locale } from "./config";
import en from "./messages/en.json";
import vi from "./messages/vi.json";

// Kiểu này làm tsc báo lỗi khi en.json thiếu khoá so với vi.json.
const messages: Record<Locale, typeof vi> = { vi, en };

export default getRequestConfig(async () => {
  const saved = cookies().get(LOCALE_COOKIE)?.value;
  const locale = isLocale(saved) ? saved : DEFAULT_LOCALE;

  return { locale, messages: messages[locale], timeZone: "Asia/Ho_Chi_Minh" };
});
