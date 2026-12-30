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

const title = "Dittosaur: stop adding icons you already have";
const description =
  "Dittosaur finds an icon in your project by its shape, whatever the file is called. Try it in your browser. Open source, and it runs on your computer.";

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
