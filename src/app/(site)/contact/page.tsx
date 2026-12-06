import type { Metadata } from "next";
import { Phone, Mail, MapPin, Clock, MessageCircle } from "lucide-react";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { getSettings } from "@/lib/settings";
import { whatsappLink } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with Stay Tuned Boutique for orders, custom stitching, sizing help or store visits.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const { contact: c } = await getSettings();
  const rows = [
    c.phone && { I: Phone, label: "Call", value: c.phone, href: `tel:${c.phone}` },
    c.whatsapp && { I: MessageCircle, label: "WhatsApp", value: "Chat with us", href: whatsappLink(c.whatsapp, "Hi Stay Tuned Boutique!") },
    c.email && { I: Mail, label: "Email", value: c.email, href: `mailto:${c.email}` },
    c.address && { I: MapPin, label: "Visit", value: c.address },
    c.hours && { I: Clock, label: "Hours", value: c.hours },
  ].filter(Boolean) as { I: typeof Phone; label: string; value: string; href?: string }[];

  return (
    <div className="container-x py-10 lg:py-14">
      <Breadcrumbs items={[{ name: "Contact" }]} />
      <header className="py-10 text-center lg:py-14">
        <p className="eyebrow">We’d love to hear from you</p>
        <h1 className="mt-3 text-5xl sm:text-6xl">Contact us</h1>
        <div className="gold-rule mx-auto mt-5" />
      </header>
      <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
        <div>
          <p className="text-[15px] leading-7 text-muted">Questions about sizing, an order or a custom design? Send us a message or reach us directly — we’ll get back to you as soon as we can.</p>
          <ul className="mt-10 space-y-6">
            {rows.map(({ I, label, value, href }) => (
              <li key={label} className="flex gap-4">
                <I className="mt-1 shrink-0 text-gold" size={20} strokeWidth={1.3} />
                <div>
                  <p className="label mb-0.5">{label}</p>
                  {href ? <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="font-serif text-xl text-deep hover:text-aqua-teal">{value}</a>
                    : <p className="whitespace-pre-line font-serif text-xl text-deep">{value}</p>}
                </div>
              </li>
            ))}
          </ul>
          {c.mapEmbedUrl && <iframe src={c.mapEmbedUrl} title="Boutique location" loading="lazy" className="mt-10 aspect-[4/3] w-full border-0" referrerPolicy="no-referrer-when-downgrade" />}
        </div>
        <div className="border border-line bg-white p-6 sm:p-10">
          <h2 className="mb-6 text-3xl">Send a message</h2>
          <EnquiryForm variant="general" />
        </div>
      </div>
    </div>
  );
}
