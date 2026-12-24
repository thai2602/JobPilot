import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import JobsPage from "../../features/jobs/JobsPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("jobsTitle"), description: t("jobsDescription") };
}

export default function Page() {
  return <JobsPage />;
}
