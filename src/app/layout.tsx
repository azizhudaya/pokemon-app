import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { QueryProvider } from "@/features/pokemon-data/query-provider";
import { MigrationGate } from "@/components/layout/migration-gate";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  // 700 for headings, 600 for move chips.
  weight: ["600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "VGC Analyzer",
  description:
    "Build a VGC team and see its weaknesses, coverage, and speed at a glance.",
};

// Draw under the notch and home bar so env(safe-area-inset-*) has values.
export const viewport: Viewport = {
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <MigrationGate />
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
