import type { Metadata } from "next";
import { CartProvider } from "@/components/site/CartProvider";
import { SiteConfigProvider } from "@/components/site/SiteConfig";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { CartDrawer } from "@/components/site/CartDrawer";
import { WhatsAppButton } from "@/components/site/WhatsAppButton";
import { JsonLd } from "@/components/site/JsonLd";
import { getSettings } from "@/lib/settings";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { CurrencyProvider } from "@/components/site/Currency";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getSettings();
  return {
    verification: {
      ...(seo.googleVerification ? { google: seo.googleVerification } : {}),
      ...(seo.bingVerification ? { other: { "msvalidate.01": seo.bingVerification } } : {}),
    },
    keywords: seo.keywords ? seo.keywords.split(",").map((k) => k.trim()).filter(Boolean) : undefined,
    other: {
      ...(seo.address.region ? { "geo.region": "IN-TN", "geo.placename": seo.address.city } : {}),
    },
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const ad = s.seo.address;
  const phone = s.contact.phone.replace(/\s/g, "");
  return (
    <CurrencyProvider>
    <CartProvider>
      <SiteConfigProvider value={{ whatsapp: s.contact.whatsapp, siteUrl: SITE_URL, sizeChart: s.sizeChart.rows.length ? s.sizeChart : null }}>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-deep focus:px-4 focus:py-2 focus:text-ivory">Skip to content</a>
        <Header />
        <main id="main" className="min-h-[60vh]">{children}</main>
        <Footer />
        <CartDrawer freeAbove={s.shipping.freeAbove} />
        <WhatsAppButton number={s.contact.whatsapp} />
        <JsonLd data={{
          "@context": "https://schema.org", "@type": "ClothingStore", "@id": `${SITE_URL}/#store`, name: SITE_NAME, url: SITE_URL,
          description: s.seo.description,
          logo: `${SITE_URL}/brand/logo.png`, image: `${SITE_URL}/brand/og-default.jpg`,
          ...(phone ? { telephone: phone } : {}),
          ...(s.contact.email ? { email: s.contact.email } : {}),
          ...(s.seo.foundingDate ? { foundingDate: s.seo.foundingDate } : {}),
          ...(ad.city ? {
            address: { "@type": "PostalAddress", streetAddress: ad.street, addressLocality: ad.city, addressRegion: ad.region, postalCode: ad.postalCode, addressCountry: "IN" },
          } : s.contact.address ? { address: s.contact.address } : {}),
          areaServed: "IN", currenciesAccepted: "INR", paymentAccepted: "UPI, Credit Card, Debit Card, Net Banking",
          ...(s.social.googleBusiness ? { hasMap: s.social.googleBusiness } : {}),
          sameAs: [s.social.instagram, s.social.facebook, s.social.youtube, s.social.googleBusiness].filter(Boolean),
        }} />
      </SiteConfigProvider>
    </CartProvider>
    </CurrencyProvider>
  );
}
