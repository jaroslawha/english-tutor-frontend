import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "English AI Tutor — Rozmowy po angielsku i feedback PL",
  description:
    "Konwersacje głosowe po angielsku z korektorem AI, szlifowanie słówek i podsumowanie po polsku z eksportem do PDF 1×A4.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pl" className={jakarta.variable}>
      <body className="font-sans antialiased text-slate-900 selection:bg-sky-200 selection:text-sky-950">
        {children}
      </body>
    </html>
  );
}
