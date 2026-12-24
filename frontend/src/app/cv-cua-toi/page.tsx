import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import AuthenticatedRoute from "../../components/AuthenticatedRoute";
import MyCvsPage from "../../features/cv-builder/MyCvsPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("myCvsTitle"), description: t("myCvsDescription") };
}

export default function Page() {
  return <AuthenticatedRoute><MyCvsPage /></AuthenticatedRoute>;
}
