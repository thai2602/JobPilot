import "../index.css";
import "../responsive.css";
import Header from "../layouts/Header";
import Footer from "../layouts/Footer";
import FloatingChatbot from "../components/FloatingChatbot";
import RouteAwareMain from "../components/RouteAwareMain";
import { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import Script from "next/script";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("title"), description: t("description") };
}

// Thu nhỏ 10% trên điện thoại để mỗi màn hình hiện được nhiều nội dung hơn (desktop bỏ qua thẻ này)
export const viewport: Viewport = { width: "device-width", initialScale: 0.9 };

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();

  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider>
        <div className="min-h-screen bg-white text-gray-900 flex flex-col">
          <div className="pointer-events-none fixed inset-0 -z-10 opacity-40" />
          <Header />
          <RouteAwareMain>
            {children}
          </RouteAwareMain>
          <FloatingChatbot />
          <Footer />
        </div>
        </NextIntlClientProvider>
        <Script
          id="google-identity-services"
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
