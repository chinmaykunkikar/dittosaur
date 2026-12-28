import type { Metadata } from "next";

export function sharing(title: string, description: string, url: string): Metadata {
  return {
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "Dittosaur", type: "website", locale: "en_GB" },
  };
}
