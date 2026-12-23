import Link from "next/link";
import Image from "next/image";
import { Phone, Mail, Clock } from "lucide-react";
import { InstagramIcon, FacebookIcon, YoutubeIcon, WhatsAppIcon } from "./SocialIcons";
import { getStockedCategories as getCategories } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { whatsappLink } from "@/lib/utils";
import { CurrencySelect } from "./Currency";

export async function Footer() {
  const [cats, s] = await Promise.all([getCategories().catch(() => []), getSettings()]);
  const c = s.contact;
  const socials = ([["Instagram", s.social.instagram, InstagramIcon], ["Facebook", s.social.facebook, FacebookIcon], ["YouTube", s.social.youtube, YoutubeIcon]] as const).filter(([, u]) => u);
  const mapsUrl = s.social.googleBusiness || (c.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Stay Tuned Boutique, ${c.address.replace(/\n/g, " ")}`)}` : "");
  const h = "mb-5 text-[11px] font-medium uppercase tracking-[0.28em] text-gold";
  const a = "text-sm text-ivory/75 transition hover:text-ivory";
  const icon = "grid h-8 w-8 shrink-0 place-items-center rounded-full border border-gold/40 text-gold";
  const row = "flex items-center gap-3";

  return (
    <footer className="bg-deep text-ivory">
      <div className="container-x grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.3fr] lg:gap-10">
        <div>
          <Image src="/brand/logo-white.png" alt="Stay Tuned Boutique" width={982} height={783} className="h-24 w-auto" />
          <p className="mt-6 max-w-xs text-sm leading-6 text-ivory/70">
            Handcrafted, customised women’s wear from Madurai — maxi dresses, Anarkalis, suit sets and sarees, made in your size with the details you love.
          </p>
          {s.seo.foundingDate && <p className="mt-4 text-[10px] font-medium uppercase tracking-[0.3em] text-gold/80">Since {s.seo.foundingDate}</p>}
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
            {[["About us", "/about"], ["Customer reviews", "/reviews"], ["Contact us", "/contact"], ["Shipping policy", "/policies/shipping"], ["Returns & refunds", "/policies/refund"], ["Exchange policy", "/policies/exchange"], ["Privacy policy", "/policies/privacy"], ["Terms of service", "/policies/terms"]].map(([l, u]) => (
              <li key={u}><Link href={u} className={a}>{l}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <p className={h}>Visit &amp; contact</p>
          <ul className="space-y-3.5 text-sm text-ivory/75">
            {c.address && (
              <li className="pb-1">
                <span className="block whitespace-pre-line leading-6">{c.address}</span>
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-[11px] uppercase tracking-[0.18em] text-gold hover:text-ivory">Get directions</a>
                {s.social.googleReview && <a href={s.social.googleReview} target="_blank" rel="noopener noreferrer" className="ml-4 mt-1 inline-block text-[11px] uppercase tracking-[0.18em] text-gold hover:text-ivory">Review us on Google</a>}
              </li>
            )}
            {c.phone && <li><a href={`tel:${c.phone.replace(/\s/g, "")}`} className={`${row} ${a}`}><span className={icon}><Phone size={14} /></span>{c.phone}</a></li>}
            {c.whatsapp && <li><a href={whatsappLink(c.whatsapp, "Hi Stay Tuned Boutique!")} target="_blank" rel="noopener noreferrer" className={`${row} ${a}`}><span className={icon}><WhatsAppIcon size={15} /></span>Chat on WhatsApp</a></li>}
            {c.email && <li><a href={`mailto:${c.email}`} className={`${row} ${a} break-all`}><span className={icon}><Mail size={14} /></span>{c.email}</a></li>}
            {c.hours && <li className={row}><span className={icon}><Clock size={14} /></span><span>{c.hours}</span></li>}
          </ul>
          {socials.length > 0 && (
            <div className="mt-6 flex gap-3">
              {socials.map(([l, u, Icon]) => (
                <a key={l} href={u} target="_blank" rel="noopener noreferrer" aria-label={`Stay Tuned Boutique on ${l}`}
                  className="grid h-10 w-10 place-items-center rounded-full border border-gold/50 text-gold transition hover:bg-gold hover:text-rich"><Icon size={18} /></a>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="border-t border-ivory/10">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-6 text-center text-[11px] tracking-[0.12em] text-ivory/50 sm:flex-row sm:text-left">
          <span>© {new Date().getFullYear()} Stay Tuned Boutique, Madurai. All rights reserved.</span>
          <span className="flex items-center gap-4"><CurrencySelect className="text-ivory/70" /><span>Secure payments by Razorpay</span></span>
        </div>
      </div>
    </footer>
  );
}
