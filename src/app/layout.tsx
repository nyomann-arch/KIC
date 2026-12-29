import type { Metadata } from "next";
import {
  Bricolage_Grotesque,
  DM_Mono,
  DM_Sans,
} from "next/font/google";
import { sidebarBootScript } from "@/lib/sidebar";
import { QueryProviders } from "@/app/(workspace)/providers";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

const dmMono = DM_Mono({
  variable: "--font-dm-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: {
    default: "KIC — Kertas Kerja Internal Control",
    template: "%s | KIC",
  },
  description: "Ruang kerja pribadi auditor cabang untuk pemeriksaan internal.",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${bricolage.variable} ${dmSans.variable} ${dmMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <script dangerouslySetInnerHTML={{ __html: sidebarBootScript }} />
        <QueryProviders>{children}</QueryProviders>
      </body>
    </html>
  );
}
