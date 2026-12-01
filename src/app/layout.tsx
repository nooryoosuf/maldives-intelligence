import type { Metadata } from "next";
import localFont from "next/font/local";
import "@fontsource-variable/inter";
import "./globals.css";
import { IntelligenceProvider } from "@/context/IntelligenceContext";
import { AppShell } from "@/components/shell/AppShell";

const dvHeadlineFont = localFont({
  src: "./fonts/MV_Waheed.ttf",
  variable: "--font-dv-heading",
  display: "swap",
});

const dvBodyFont = localFont({
  src: "./fonts/AK_Rasmee.otf",
  variable: "--font-dv-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Maldives Intelligence",
  description:
    "Private news monitoring for the Maldives: sources, developing stories, incidents and daily briefings.",
};

// Runs before paint so the saved theme and language never flash. Light is the default.
const initScript = `try{if(localStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark');var l=localStorage.getItem('mv_intel_lang');if(l==='dv'){document.documentElement.lang='dv';document.documentElement.dir='rtl';}}catch(e){}`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${dvHeadlineFont.variable} ${dvBodyFont.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: initScript }} />
      </head>
      <body className="font-sans antialiased selection:bg-accent/20">
        <IntelligenceProvider>
          <AppShell>{children}</AppShell>
        </IntelligenceProvider>
      </body>
    </html>
  );
}
