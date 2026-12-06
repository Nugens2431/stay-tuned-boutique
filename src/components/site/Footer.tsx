import Link from "next/link";
import Image from "next/image";
import { getStockedCategories as getCategories } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";

export async function Footer() {
  const [cats, s] = await Promise.all([getCategories().catch(() => []), getSettings()]);
  const socials = [["Instagram", s.social.instagram], ["Facebook", s.social.facebook], ["YouTube", s.social.youtube]].filter(([, u]) => u);
  const h = "mb-5 text-[11px] font-medium uppercase tracking-[0.28em] text-gold";
  const a = "text-sm text-ivory/75 transition hover:text-ivory";
  return (
    <footer className="bg-deep text-ivory">
      <div className="container-x grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Image src="/brand/logo-white.png" alt="Stay Tuned Boutique" width={982} height={783} className="h-24 w-auto" />
          <p className="mt-6 max-w-xs text-sm leading-6 text-ivory/70">Women’s ethnic wear — kurtis, Anarkalis and embroidered outfits, ready to wear or tailored to you.</p>
        </div>
        <div>
          <p className={h}>Shop</p>
          <ul className="space-y-3">
            <li><Link href="/shop" className={a}>All products</Link></li>
            {cats.slice(0, 5).map((c) => <li key={c.id}><Link href={`/collections/${c.slug}`} className={a}>{c.name}</Link></li>)}
          </ul>
        </div>
        <div>
          <p className={h}>Boutique</p>
          <ul className="space-y-3">
            {[["Custom orders", "/custom-orders"], ["About us", "/about"], ["Contact", "/contact"], ["Shipping policy", "/policies/shipping"], ["Refund policy", "/policies/refund"], ["Exchange policy", "/policies/exchange"], ["Privacy policy", "/policies/privacy"], ["Terms of service", "/policies/terms"]].map(([l, u]) => (
              <li key={u}><Link href={u} className={a}>{l}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <p className={h}>Visit &amp; contact</p>
          <ul className="space-y-3 text-sm text-ivory/75">
            {s.contact.address && <li className="whitespace-pre-line">{s.contact.address}</li>}
            {s.contact.phone && <li><a href={`tel:${s.contact.phone}`} className={a}>{s.contact.phone}</a></li>}
            {s.contact.email && <li><a href={`mailto:${s.contact.email}`} className={a}>{s.contact.email}</a></li>}
            {s.contact.hours && <li>{s.contact.hours}</li>}
          </ul>
          {socials.length > 0 && (
            <div className="mt-6 flex gap-5">
              {socials.map(([l, u]) => <a key={l} href={u} target="_blank" rel="noopener noreferrer" className="text-[11px] uppercase tracking-[0.2em] text-ivory/80 hover:text-gold">{l}</a>)}
            </div>
          )}
        </div>
      </div>
      <div className="border-t border-ivory/10">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-6 text-[11px] tracking-[0.12em] text-ivory/50 sm:flex-row">
          <span>© {new Date().getFullYear()} Stay Tuned Boutique. All rights reserved.</span>
          <span>Secure payments by Razorpay</span>
        </div>
      </div>
    </footer>
  );
}
