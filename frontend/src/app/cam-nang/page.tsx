import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import HandbookPage from "../../features/blog/HandbookPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("handbookTitle"), description: t("handbookDescription") };
}

export default function Page() {
  return <HandbookPage />;
}
