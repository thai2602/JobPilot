import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import CvTemplatesPage from "../../features/cv-builder/CvTemplatesPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("cvTemplatesTitle"), description: t("cvTemplatesDescription") };
}

export default function Page() {
  return <CvTemplatesPage />;
}
