import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import CompaniesPage from "../../features/companies/CompaniesPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("companiesTitle"), description: t("companiesDescription") };
}

export default function Page() {
  return <CompaniesPage />;
}
