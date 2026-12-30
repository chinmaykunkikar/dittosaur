import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import { sharing } from "./sharing";

const familjen = Familjen_Grotesk({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  variable: "--font-familjen",
});

const title = "Dittosaur: get your icons under control";
const description =
  "See every icon file in your codebase, find the duplicates, and check before you add another. Try it in your browser. Open source, and it runs on your computer.";

export const metadata: Metadata = {
  metadataBase: process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined,
  title: { default: title, template: "%s · Dittosaur" },
  twitter: { card: "summary_large_image" },
  ...sharing(title, description, "/"),
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={familjen.variable} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
