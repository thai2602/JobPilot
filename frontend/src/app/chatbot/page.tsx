import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import AuthenticatedRoute from "../../components/AuthenticatedRoute";
import ChatbotPage from "../../features/chatbot/ChatbotPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("chatbotTitle"), description: t("chatbotDescription") };
}

export default function Page() {
  return <AuthenticatedRoute><ChatbotPage /></AuthenticatedRoute>;
}
