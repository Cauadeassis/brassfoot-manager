import { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { Oswald, IBM_Plex_Mono, Barlow } from "next/font/google";
import "./global.css";
import CardModal from "../components/modals/card";
import SaveSynchronizer from "../components/saveSynchronizer";
import Toast from "../components/toast";
import SettingsModal from "../components/modals/settings";
import SavesModal from "../components/modals/saves";
const oswald = Oswald({ subsets: ["latin"], variable: "--font-oswald" });
const ibmPlexMono = IBM_Plex_Mono({
  weight: ["400", "500"],
  subsets: ["latin"],
  variable: "--font-mono",
});
const barlow = Barlow({
  weight: ["300", "400", "500"],
  subsets: ["latin"],
  variable: "--font-barlow",
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      className={`${oswald.variable} ${ibmPlexMono.variable} ${barlow.variable}`}
    >
      <body>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <SaveSynchronizer />
          {children}
          <CardModal />
          <SettingsModal />
          <SavesModal />
          <Toast />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
