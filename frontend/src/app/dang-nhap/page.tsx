import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import LoginPage from "../../features/auth/LoginPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("loginTitle"), description: t("loginDescription") };
}

export default function Page() {
  return <LoginPage />;
}
