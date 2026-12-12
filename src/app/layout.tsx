import type { Metadata } from "next";
import { Cinzel, Inter } from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-cinzel",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Digital Book — The Great Library",
  description:
    "Wizarding Grand Library catalog platform for managing Spellbooks, Master Authors, and Publishing Houses.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cinzel.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F7F5EE] text-[#0F172A]">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
