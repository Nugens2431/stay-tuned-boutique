import type { Metadata, Viewport } from "next";
import { cormorant, montserrat, pinyon } from "./fonts";
import { SITE_URL, SITE_NAME } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} — Custom Kurtis, Anarkalis & Ethnic Wear`, template: `%s | ${SITE_NAME}` },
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
