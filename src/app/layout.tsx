import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "English AI Tutor — Rozmowy głosowe po angielsku",
  description: "Ćwicz rozmowy po angielsku z lektorem AI w 2-minutowych rundach i odbieraj podsumowanie po polsku.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl">
      <body className="antialiased selection:bg-sky-200 selection:text-sky-950">{children}</body>
    </html>
  );
}
