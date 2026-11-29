import type { Metadata } from "next";
import "./globals.css";
import { IntelligenceProvider } from "@/context/IntelligenceContext";
import { AppShell } from "@/components/shell/AppShell";

export const metadata: Metadata = {
  title: "Maldives Intelligence — Newsroom Discovery & OSINT Platform",
  description:
    "Private AI-powered news monitoring, multi-source developing story tracking, incident intelligence, and Telegram briefing desk covering the Maldives and Indian Ocean.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans antialiased selection:bg-blue-600/40 selection:text-white">
        <IntelligenceProvider>
          <AppShell>{children}</AppShell>
        </IntelligenceProvider>
      </body>
    </html>
  );
}
