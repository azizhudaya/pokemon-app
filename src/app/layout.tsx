import type { Metadata } from "next";
import { Geist, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { QueryProvider } from "@/features/pokemon-data/query-provider";
import { MigrationGate } from "@/components/layout/migration-gate";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "VGC // Analyzer",
  description:
    "Team synergy, damage category, and speed tier analysis for competitive Pokémon beginners.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <MigrationGate />
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
