import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const familjen = Familjen_Grotesk({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  variable: "--font-familjen",
});

const title = "Dittosaur: see if you already have that icon";
const description =
  "Paste an icon and see whether your project already has it, what the file is called and where it’s used. Open source, and it runs on your computer.";

export const metadata: Metadata = {
  metadataBase: process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined,
  title: { default: title, template: "%s · Dittosaur" },
  description,
  openGraph: { title, description, siteName: "Dittosaur", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={familjen.variable}>
      <body>{children}</body>
    </html>
  );
}
