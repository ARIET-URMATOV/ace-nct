import type { Metadata } from "next";
import { Golos_Text, Source_Serif_4 } from "next/font/google";
import { HeroUIProvider } from "@heroui/system";
import "./styles/globals.css";
import NextIntlProvider from "./providers/NextIntlProvider";
import { ThemeProvider } from "./providers/ThemeProvider";
import { AccountProvider } from "@/features/account/AccountProvider";
import { getLocale } from "next-intl/server";

const golos = Golos_Text({
  variable: "--font-golos",
  subsets: ["latin", "cyrillic"],
});

// Headings and figure captions.
const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin", "cyrillic"],
});


const ky = {
  title: "AceNCT — Экзамендерге даярдык",
  description: "НЦТ, ЖРТ жана ОГЭге акысыз даярдык: темаларды ырааты менен үйрөнүү, ар бир катаны талдоо жана аралыктуу кайталоо.",
};

export const generateMetadata = async (): Promise<Metadata> =>
  (await getLocale()) === "ky"
    ? { ...metadata, title: ky.title, description: ky.description, openGraph: { ...metadata.openGraph, title: ky.title, description: ky.description, locale: "ky_KG" } }
    : metadata;

const metadata: Metadata = {
  metadataBase: new URL("https://acenct.com"),
  title: "AceNCT — Подготовка к экзаменам",
  description: "Бесплатная подготовка к НЦТ, ОРТ и ОГЭ: последовательное изучение тем, разбор каждой ошибки и интервальное повторение.",
  icons: {
    icon: "/acenct-logo.svg"
  },
  keywords: [
    "подготовка к экзаменам",
    "подготовка к НЦТ",
    "подготовка к ОРТ",
    "подготовка к ОГЭ",
    "тесты онлайн бесплатно",
    "подготовка к экзаменам Кыргызстан",
    "ЖРТга даярдык",
    "экзамендерге даярдык"
  ],
  authors: [{ name: "Ariet" }],
  creator: "AceNCT",

  openGraph: {
    title: "AceNCT — Подготовка к экзаменам с умом",
    description:
      "Последовательное изучение тем, разбор каждой ошибки и интервальное повторение. Бесплатно.",
    url: "https://acenct.com",
    siteName: "AceNCT",
    images: [
      {
        url: "/og-acenct-image.png",
        width: 1200,
        height: 630,
        alt: "Превью платформы AceNCT",
      },
    ],
    locale: "ru_RU",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: "AceNCT — Подготовка к экзаменам",
    description:
      "Знания по предметам, которые работают на любом экзамене: НЦТ, ОРТ, ОГЭ.",
    images: ["/og-acenct-image.png"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body
        className={`${golos.variable} ${sourceSerif.variable} antialiased`}
      >
        <HeroUIProvider>
          <NextIntlProvider>
            <ThemeProvider>
              <AccountProvider>{children}</AccountProvider>
            </ThemeProvider>
          </NextIntlProvider>
        </HeroUIProvider>
      </body>
    </html>
  );
}
