/**
 * Ngôn ngữ và thông báo cho tầng gọi API, nơi nằm ngoài React nên không dùng được next-intl.
 * Lỗi do máy chủ trả về đã đúng ngôn ngữ nhờ header Accept-Language; ở đây chỉ còn lỗi phát sinh phía trình duyệt.
 */
import { DEFAULT_LOCALE } from "./config";

const MESSAGES = {
   unreachable: {
      vi: "Không thể kết nối backend tại {url}. Hãy kiểm tra kết nối và thử lại.",
      en: "Could not reach the backend at {url}. Check your connection and try again.",
   },
   requestFailed: { vi: "Yêu cầu thất bại", en: "Request failed" },
   invalidJson: { vi: "Backend trả về dữ liệu JSON không hợp lệ.", en: "The server returned invalid JSON." },
   noStream: { vi: "Backend không trả về dữ liệu stream.", en: "The server did not return a stream." },
   chatUnreachable: { vi: "Không thể kết nối tới chatbot.", en: "Could not reach the chatbot." },
   connection: { vi: "Lỗi kết nối.", en: "Connection error." },
   pdfOnly: {
      vi: "Hiện tại hệ thống chỉ hỗ trợ trích xuất CV định dạng PDF.",
      en: "Only PDF CVs can be imported for now.",
   },
   invalidUser: { vi: "Dữ liệu người dùng không hợp lệ.", en: "The user data is invalid." },
   missingToken: { vi: "Backend không trả về access token hợp lệ.", en: "The server did not return a valid access token." },
   invalidSession: {
      vi: "Phiên đăng nhập backend trả về không hợp lệ hoặc đã hết hạn.",
      en: "The sign-in session from the server is invalid or has expired.",
   },
} as const;

/** Ngôn ngữ đang hiển thị, lấy từ <html lang>; không đọc được thì dùng ngôn ngữ mặc định. */
export const getUiLocale = (): "vi" | "en" =>
   typeof document !== "undefined" && document.documentElement.lang === "vi" ? "vi" : DEFAULT_LOCALE;

export const serviceMessage = (key: keyof typeof MESSAGES): string => MESSAGES[key][getUiLocale()];
