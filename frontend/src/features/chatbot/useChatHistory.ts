import { useEffect, type Dispatch, type SetStateAction } from "react";
import { chatApi } from "../../services/chatbotApi";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
  failed?: boolean;
}

/**
 * Hiện lại hội thoại chính mỗi khi reloadKey đổi (null = chưa cần tải). Chỉ người đã đăng nhập mới chat được.
 * Khung chat nổi và trang /chatbot dùng chung một hội thoại nên mở lại là đọc lại.
 */
export function useChatHistory(
  setMessages: Dispatch<SetStateAction<Message[]>>,
  reloadKey: string | null,
) {
  useEffect(() => {
    if (reloadKey === null) return;
    let cancelled = false;
    chatApi.getHistory()
      .then((history) => {
        if (cancelled) return;
        const loaded = history.flatMap((item, index): Message[] =>
          item.role === "system" || !item.content
            ? []
            : [{ id: `history-${index}`, role: item.role, content: item.content }]);
        // Đang chờ câu trả lời thì giữ nguyên những gì đang hiển thị
        setMessages((current) => (current.some((m) => m.isStreaming) ? current : loaded));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [reloadKey, setMessages]);
}
