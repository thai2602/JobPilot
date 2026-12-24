import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import RegisterPage from "../../features/auth/RegisterPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("registerTitle"), description: t("registerDescription") };
}

export default function Page() {
  return <RegisterPage />;
}
