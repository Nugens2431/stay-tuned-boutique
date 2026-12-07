import type { Metadata, Viewport } from "next";
import { cormorant, montserrat, pinyon } from "./fonts";
import { SITE_URL, SITE_NAME } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} — Custom Maxi Dresses & Ethnic Wear, Madurai`, template: `%s | ${SITE_NAME}` },
  description: "Handcrafted, customised women’s wear from Madurai since 2021 — maxi dresses, Anarkalis, suit sets and sarees. Sizes XXXS to 5XL.",
  creator: SITE_NAME, publisher: SITE_NAME, category: "Fashion",
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_IN", images: ["/brand/og-default.jpg"] },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#06464E", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${cormorant.variable} ${montserrat.variable} ${pinyon.variable}`}>
      <body>{children}</body>
    </html>
  );
}
