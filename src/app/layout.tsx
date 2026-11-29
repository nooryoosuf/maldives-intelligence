import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { IntelligenceProvider } from "@/context/IntelligenceContext";
import { AppShell } from "@/components/shell/AppShell";

export const metadata: Metadata = {
  title: "Maldives Intelligence",
  description:
    "Private news monitoring for the Maldives: sources, developing stories, incidents and daily briefings.",
};

// Runs before paint so the saved theme never flashes. Light is the default.
const themeScript = `try{if(localStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans antialiased selection:bg-accent/20">
        <IntelligenceProvider>
          <AppShell>{children}</AppShell>
        </IntelligenceProvider>
      </body>
    </html>
  );
}
