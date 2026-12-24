import type { Locale } from "./config";
import type messages from "./messages/vi.json";

// Gõ sai khoá trong t("...") sẽ bị tsc báo lỗi.
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
  }
}
