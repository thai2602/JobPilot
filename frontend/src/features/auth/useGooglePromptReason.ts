import { useTranslations } from "next-intl";

const KNOWN_REASONS = [
   "invalid_client",
   "missing_client_id",
   "unregistered_origin",
   "secure_http_required",
   "browser_not_supported",
   "opt_out_or_no_session",
   "suppressed_by_user",
   "unknown_reason",
] as const;

type KnownReason = (typeof KNOWN_REASONS)[number];

const isKnownReason = (reason: string): reason is KnownReason =>
   (KNOWN_REASONS as readonly string[]).includes(reason);

/** Đổi mã lý do Google Sign-In thành câu theo ngôn ngữ đang chọn. */
export function useGooglePromptReason() {
   const t = useTranslations("auth.google");

   return (reason: string) =>
      isKnownReason(reason) ? t(`reasons.${reason}`) : t("reasonOther", { reason });
}
