import type { Metadata } from "next";
import { Be_Vietnam_Pro, JetBrains_Mono, Newsreader } from "next/font/google";
import { Toaster } from "sonner";
import { AppStoreProvider } from "@/core/store/app-store";
import { I18nProvider } from "@/core/i18n";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "IntervAI — Luyện phỏng vấn IT & Kiểm tra CV chuẩn ATS",
  description:
    "Ứng dụng web hỗ trợ ôn luyện phỏng vấn kỹ thuật IT bằng giọng nói, phân tích CV PDF/DOCX theo chuẩn ATS, lộ trình học và bài tập coding.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`dark ${beVietnamPro.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen selection:bg-[var(--accent-soft)] selection:text-[var(--accent)]">
        <AppStoreProvider>
          <I18nProvider>
          <TooltipProvider>
          {children}
          <Toaster position="bottom-right" richColors />
        </TooltipProvider>
          </I18nProvider>
        </AppStoreProvider>
      </body>
    </html>
  );
}
