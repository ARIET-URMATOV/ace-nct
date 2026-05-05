import type { Metadata } from "next";
import { Jost, Arimo } from "next/font/google";
import "./styles/globals.css";
import Layout from "./_layout";
import Providers from "./providers";

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin", "cyrillic"],
});

const arimo = Arimo({
  variable: "--font-arimo",
  subsets: ["latin", "cyrillic"]
})

export const metadata: Metadata = {
  title: "AceNCT — Подготовка к НЦТ",
  description: "Практические тесты НЦТ, отслеживание прогресса и улучшение результатов вместе с AceNCT.",
  icons: {
    icon: "/acenct-logo.svg"
  },
  keywords: [
    "НЦТ подготовка",
    "тесты НЦТ",
    "НЦТ Кыргызстан",
    "подготовка к НЦТ онлайн"
  ],
  authors: [{ name: "Ariet" }],
  creator: "AceNCT",
  metadataBase: new URL('http://localhost:3000'),

  openGraph: {
    title: "AceNCT — Подготовка к НЦТ с умом",
    description:
      "Проходите тесты НЦТ, отслеживайте прогресс и повышайте свои результаты.",
    url: "http://localhost:3000",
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
    title: "AceNCT — Подготовка к экзамену НЦТ",
    description:
      "Практикуйтесь на тестах НЦТ и повышайте свои баллы вместе с AceNCT.",
    images: ["/og-acenct-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  const saved = localStorage.getItem('theme');
                  const isDark = saved === 'dark' || 
                    (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches);
                  
                  if (isDark) {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body
        className={`${jost.variable} ${arimo.variable}  antialiased `}
      >
        <Providers>
          <Layout>{children}</Layout>
        </Providers>
      </body>
    </html>
  );
}