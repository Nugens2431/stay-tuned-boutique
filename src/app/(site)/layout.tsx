import { CartProvider } from "@/components/site/CartProvider";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { CartDrawer } from "@/components/site/CartDrawer";
import { WhatsAppButton } from "@/components/site/WhatsAppButton";
import { JsonLd } from "@/components/site/JsonLd";
import { getSettings } from "@/lib/settings";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <CartProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-deep focus:px-4 focus:py-2 focus:text-ivory">Skip to content</a>
      <Header />
      <main id="main" className="min-h-[60vh]">{children}</main>
      <Footer />
      <CartDrawer freeAbove={s.shipping.freeAbove} />
      <WhatsAppButton number={s.contact.whatsapp} />
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "ClothingStore", name: SITE_NAME, url: SITE_URL,
        logo: `${SITE_URL}/brand/logo.png`, image: `${SITE_URL}/brand/og-default.jpg`,
        ...(s.contact.phone ? { telephone: s.contact.phone } : {}),
        ...(s.contact.email ? { email: s.contact.email } : {}),
        ...(s.contact.address ? { address: s.contact.address } : {}),
        sameAs: [s.social.instagram, s.social.facebook, s.social.youtube].filter(Boolean),
      }} />
    </CartProvider>
  );
}
