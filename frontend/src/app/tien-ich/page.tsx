import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import UtilitiesPage from "../../features/utilities/UtilitiesPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("toolsTitle"), description: t("toolsDescription") };
}

export default function Page() {
  return <UtilitiesPage />;
}
