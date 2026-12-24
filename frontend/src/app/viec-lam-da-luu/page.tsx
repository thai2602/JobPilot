import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import SavedJobsPage from "../../features/jobs/SavedJobsPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("savedTitle"), description: t("savedDescription") };
}

export default function Page() {
  return <SavedJobsPage />;
}
