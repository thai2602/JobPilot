import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import AuthenticatedRoute from "../../../../components/AuthenticatedRoute";
import CvEditorPage from "../../../../features/cv-builder/CvEditorPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("updateCvTitle"), description: t("updateCvDescription") };
}

export default function Page() {
  return <AuthenticatedRoute><CvEditorPage /></AuthenticatedRoute>;
}
