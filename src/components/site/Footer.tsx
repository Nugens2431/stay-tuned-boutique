import Link from "next/link";
import Image from "next/image";
import { MapPin, Phone, Mail, Clock, MessageCircle } from "lucide-react";
import { getStockedCategories as getCategories } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { whatsappLink } from "@/lib/utils";

export async function Footer() {
  const [cats, s] = await Promise.all([getCategories().catch(() => []), getSettings()]);
  const c = s.contact;
  const socials = [["Instagram", s.social.instagram], ["Facebook", s.social.facebook], ["YouTube", s.social.youtube]].filter(([, u]) => u);
  const mapsUrl = c.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Stay Tuned Boutique, ${c.address.replace(/\n/g, " ")}`)}` : "";
  const h = "mb-5 text-[11px] font-medium uppercase tracking-[0.28em] text-gold";
  const a = "text-sm text-ivory/75 transition hover:text-ivory";
  const icon = "mt-0.5 shrink-0 text-gold";

  return (
    <footer className="bg-deep text-ivory">
      <div className="container-x grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.3fr] lg:gap-10">
        <div>
          <Image src="/brand/logo-white.png" alt="Stay Tuned Boutique" width={982} height={783} className="h-24 w-auto" />
          <p className="mt-6 max-w-xs text-sm leading-6 text-ivory/70">
            Handcrafted, customised women’s wear from Madurai — maxi dresses, Anarkalis, suit sets and sarees, made in your size with the details you love.
          </p>
          {s.seo.foundingDate && <p className="mt-4 font-script text-2xl text-gold">Since {s.seo.foundingDate}</p>}
        </div>

        <div>
          <p className={h}>Shop</p>
          <ul className="space-y-3">
            <li><Link href="/shop" className={a}>All products</Link></li>
            {cats.slice(0, 8).map((x) => <li key={x.id}><Link href={`/collections/${x.slug}`} className={a}>{x.name}</Link></li>)}
            <li><Link href="/custom-orders" className={a}>Custom orders</Link></li>
          </ul>
        </div>

        <div>
          <p className={h}>Help</p>
          <ul className="space-y-3">
            {[["About us", "/about"], ["Contact us", "/contact"], ["Shipping policy", "/policies/shipping"], ["Returns & refunds", "/policies/refund"], ["Exchange policy", "/policies/exchange"], ["Privacy policy", "/policies/privacy"], ["Terms of service", "/policies/terms"]].map(([l, u]) => (
              <li key={u}><Link href={u} className={a}>{l}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <p className={h}>Visit &amp; contact</p>
          <ul className="space-y-4 text-sm text-ivory/75">
            {c.address && (
              <li className="flex gap-3"><MapPin size={16} className={icon} />
                <span><span className="whitespace-pre-line">{c.address}</span><br />
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-[11px] uppercase tracking-[0.18em] text-gold hover:text-ivory">Get directions</a></span>
              </li>
            )}
            {c.phone && <li className="flex gap-3"><Phone size={16} className={icon} /><a href={`tel:${c.phone.replace(/\s/g, "")}`} className={a}>{c.phone}</a></li>}
            {c.whatsapp && <li className="flex gap-3"><MessageCircle size={16} className={icon} /><a href={whatsappLink(c.whatsapp, "Hi Stay Tuned Boutique!")} target="_blank" rel="noopener noreferrer" className={a}>Chat on WhatsApp</a></li>}
            {c.email && <li className="flex gap-3"><Mail size={16} className={icon} /><a href={`mailto:${c.email}`} className={a}>{c.email}</a></li>}
            {c.hours && <li className="flex gap-3"><Clock size={16} className={icon} /><span>{c.hours}</span></li>}
          </ul>
          {socials.length > 0 && (
            <div className="mt-6 flex gap-5">
              {socials.map(([l, u]) => <a key={l} href={u} target="_blank" rel="noopener noreferrer" className="text-[11px] uppercase tracking-[0.2em] text-ivory/80 hover:text-gold">{l}</a>)}
            </div>
          )}
        </div>
      </div>
      <div className="border-t border-ivory/10">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-6 text-center text-[11px] tracking-[0.12em] text-ivory/50 sm:flex-row sm:text-left">
          <span>© {new Date().getFullYear()} Stay Tuned Boutique, Madurai. All rights reserved.</span>
          <span>Secure payments by Razorpay</span>
        </div>
      </div>
    </footer>
  );
}
