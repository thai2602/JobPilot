import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import UserProfilePage from "../../features/auth/UserProfilePage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("profileTitle"), description: t("profileDescription") };
}

export default function Page() {
  return <UserProfilePage />;
}
