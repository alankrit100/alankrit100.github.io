import type { Metadata, Viewport } from "next";
import { Mona_Sans, Mrs_Saint_Delafield, Tektur } from "next/font/google";
import { site } from "@/lib/content";
import "./globals.css";

const mona = Mona_Sans({ subsets: ["latin", "latin-ext"], weight: "variable", axes: ["wdth"], variable: "--mona" });
// Only the signature on the letter uses this, so it loads when the letter opens
const sign = Mrs_Saint_Delafield({ subsets: ["latin"], weight: "400", variable: "--sign", preload: false });
const tektur = Tektur({ subsets: ["latin"], weight: "variable", variable: "--tektur" });

const share = { url: "/share.png", width: 1200, height: 630, alt: "Alankrit S Bajoria. A crew of one." };

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  authors: [{ name: site.name, url: site.url }],
  alternates: { canonical: "/" },
  openGraph: { type: "profile", title: site.title, description: site.description, url: "/", siteName: site.name, locale: "en_IN", firstName: "Alankrit", lastName: "Bajoria", images: [share] },
  twitter: { card: "summary_large_image", title: site.title, description: site.description, images: [share] },
};

export const viewport: Viewport = { themeColor: "#070a10", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${mona.variable} ${tektur.variable} ${sign.variable}`}>
      <body>{children}</body>
    </html>
  );
}
