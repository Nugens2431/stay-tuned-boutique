"use client";
import { useActionState, useState } from "react";
import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { saveContent } from "@/app/admin/actions/manage";
import type { SiteSettings, HeroSlide, PromoBanner, PolicyKey } from "@/lib/settings";
import { SizeChartEditor } from "./SizeChartEditor";
import { SingleImageField } from "./SingleImageField";
import { Card, btnSecondary, inputCls } from "./ui";
import { cn } from "@/lib/utils";

function F({ label, children, cls }: { label: string; children: React.ReactNode; cls?: string }) {
  return <label className={cn("block", cls)}><span className="label">{label}</span>{children}</label>;
}

const SECTIONS = ["Homepage", "Banners", "About page", "Contact & social", "Shipping", "Policies", "Size chart", "Testimonials", "SEO"] as const;
const POLICY_LABELS: Record<PolicyKey, string> = { shipping: "Shipping policy", refund: "Returns & refunds policy", exchange: "Exchange policy", privacy: "Privacy policy", terms: "Terms of service" };

export function ContentForm({ initial }: { initial: SiteSettings }) {
  const [s, setS] = useState(initial);
  const [tab, setTab] = useState<(typeof SECTIONS)[number]>("Homepage");
  const [state, action, pending] = useActionState(saveContent, { error: "" });
  const up = <K extends keyof SiteSettings>(k: K, v: Partial<SiteSettings[K]>) => setS((p) => ({ ...p, [k]: { ...p[k], ...v } }));
  const setSlide = (i: number, v: Partial<HeroSlide>) => up("hero", { slides: s.hero.slides.map((x, j) => (j === i ? { ...x, ...v } : x)) });
  const setPromo = (i: number, v: Partial<PromoBanner>) => setS((p) => ({ ...p, promos: p.promos.map((x, j) => (j === i ? { ...x, ...v } : x)) }));
  const moveSlide = (i: number, d: number) => { const n = [...s.hero.slides]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); up("hero", { slides: n }); };

  return (
    <form action={action}>
      <input type="hidden" name="payload" value={JSON.stringify(s)} />
      <div className="sticky top-0 z-20 -mx-4 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-[#F7F5F0]/95 px-4 py-3 backdrop-blur lg:top-0">
        <div className="scrollbar-none flex gap-1 overflow-x-auto">
          {SECTIONS.map((x) => <button type="button" key={x} onClick={() => setTab(x)} className={cn("shrink-0 rounded-md px-3 py-1.5 text-sm", tab === x ? "bg-deep text-ivory" : "text-muted hover:bg-white")}>{x}</button>)}
        </div>
        <div className="flex items-center gap-3">
          {state.error && <span className="text-sm text-danger">{state.error}</span>}
          {state.ok && !pending && <span className="text-sm text-success">✓ {state.ok}</span>}
          <button disabled={pending} className="rounded-md bg-deep px-5 py-2 text-sm font-medium text-ivory hover:bg-aqua-teal disabled:opacity-50">{pending ? "Publishing…" : "Publish changes"}</button>
        </div>
      </div>

      {tab === "Homepage" && (
        <div className="space-y-6">
          <Card title="Scrolling offers strip" action={<button type="button" disabled={s.announcement.messages.length >= 8} onClick={() => up("announcement", { messages: [...s.announcement.messages, ""] })} className={btnSecondary}><Plus size={14} /> Add message</button>}>
            <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={s.announcement.enabled} onChange={(e) => up("announcement", { enabled: e.target.checked })} className="accent-deep" /> Show the strip above the header</label>
            <div className="space-y-2">
              {s.announcement.messages.map((m, i) => (
                <div key={i} className="flex gap-2">
                  <input value={m} maxLength={90} onChange={(e) => up("announcement", { messages: s.announcement.messages.map((x, j) => (j === i ? e.target.value : x)) })} placeholder="e.g. Festive offer — 10% off all maxi dresses" className={inputCls} />
                  <button type="button" onClick={() => up("announcement", { messages: s.announcement.messages.filter((_, j) => j !== i) })} className="p-2 text-danger" aria-label="Remove message"><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted">Messages scroll continuously and pause when a visitor hovers. Keep each one short.</p>
          </Card>
          <Card title="Hero slides" action={<button type="button" disabled={s.hero.slides.length >= 5} onClick={() => up("hero", { slides: [...s.hero.slides, { eyebrow: "", title: "New slide", subtitle: "", ctaLabel: "Shop now", ctaHref: "/shop", image: "/placeholders/p1.jpg" }] })} className={btnSecondary}><Plus size={14} /> Add slide</button>}>
            <div className="space-y-5">
              {s.hero.slides.map((sl, i) => (
                <div key={i} className="grid gap-5 rounded-md border border-line p-4 md:grid-cols-[180px_1fr]">
                  <div><SingleImageField folder="content" defaultValue={sl.image} onChange={(u) => setSlide(i, { image: u })} aspect="aspect-[3/4]" /><p className="mt-1 text-[11px] text-muted">Portrait (3:4), full-length model, 1200×1600 px ideal</p></div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <F label="Small heading"><input value={sl.eyebrow} onChange={(e) => setSlide(i, { eyebrow: e.target.value })} className={inputCls} /></F>
                    <F label="Main heading"><input value={sl.title} onChange={(e) => setSlide(i, { title: e.target.value })} className={inputCls} /></F>
                    <F label="Subtitle" cls="sm:col-span-2"><input value={sl.subtitle} onChange={(e) => setSlide(i, { subtitle: e.target.value })} className={inputCls} /></F>
                    <F label="Button text"><input value={sl.ctaLabel} onChange={(e) => setSlide(i, { ctaLabel: e.target.value })} className={inputCls} /></F>
                    <F label="Button link"><input value={sl.ctaHref} onChange={(e) => setSlide(i, { ctaHref: e.target.value })} placeholder="/shop" className={inputCls} /></F>
                    <div className="flex gap-2 sm:col-span-2">
                      <button type="button" disabled={i === 0} onClick={() => moveSlide(i, -1)} className={btnSecondary}><ArrowUp size={14} /></button>
                      <button type="button" disabled={i === s.hero.slides.length - 1} onClick={() => moveSlide(i, 1)} className={btnSecondary}><ArrowDown size={14} /></button>
                      <button type="button" disabled={s.hero.slides.length <= 1} onClick={() => up("hero", { slides: s.hero.slides.filter((_, j) => j !== i) })} className={cn(btnSecondary, "text-danger")}><Trash2 size={14} /> Remove</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <Card title="Brand story (homepage & About page)">
            <div className="grid gap-5 md:grid-cols-[180px_1fr]">
              <SingleImageField folder="content" defaultValue={s.brandIntro.image} onChange={(u) => up("brandIntro", { image: u })} />
              <div className="space-y-3">
                <F label="Small heading"><input value={s.brandIntro.eyebrow} onChange={(e) => up("brandIntro", { eyebrow: e.target.value })} className={inputCls} /></F>
                <F label="Heading"><input value={s.brandIntro.title} onChange={(e) => up("brandIntro", { title: e.target.value })} className={inputCls} /></F>
                <F label="Story"><textarea rows={6} value={s.brandIntro.body} onChange={(e) => up("brandIntro", { body: e.target.value })} className={inputCls} /></F>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === "Contact & social" && (
        <div className="space-y-6">
          <Card title="Contact details">
            <div className="grid gap-4 sm:grid-cols-2">
              <F label="Phone"><input value={s.contact.phone} onChange={(e) => up("contact", { phone: e.target.value })} className={inputCls} /></F>
              <F label="WhatsApp number"><input value={s.contact.whatsapp} onChange={(e) => up("contact", { whatsapp: e.target.value })} placeholder="10-digit mobile" className={inputCls} /></F>
              <F label="Email"><input value={s.contact.email} onChange={(e) => up("contact", { email: e.target.value })} className={inputCls} /></F>
              <F label="Opening hours"><input value={s.contact.hours} onChange={(e) => up("contact", { hours: e.target.value })} className={inputCls} /></F>
              <F label="Address" cls="sm:col-span-2"><textarea rows={3} value={s.contact.address} onChange={(e) => up("contact", { address: e.target.value })} className={inputCls} /></F>
              <F label="Google Maps embed URL" cls="sm:col-span-2"><input value={s.contact.mapEmbedUrl} onChange={(e) => up("contact", { mapEmbedUrl: e.target.value })} placeholder="https://www.google.com/maps/embed?pb=…" className={inputCls} /></F>
            </div>
            <p className="mt-3 text-xs text-muted">The WhatsApp number powers the floating chat button and “Ask on WhatsApp” on product pages.</p>
          </Card>
          <Card title="Social links">
            <div className="grid gap-4 sm:grid-cols-3">
              {(["instagram", "facebook", "youtube"] as const).map((k) => <F key={k} label={k === "youtube" ? "YouTube" : `New ${k === "instagram" ? "Instagram" : "Facebook"} business page`}><input value={s.social[k]} onChange={(e) => up("social", { [k]: e.target.value })} placeholder="https://" className={inputCls} /></F>)}
            </div>
          </Card>
          <Card title="Google Business Profile (Maps)">
            <div className="grid gap-4 sm:grid-cols-2">
              <F label="Google Maps profile link"><input value={s.social.googleBusiness} onChange={(e) => up("social", { googleBusiness: e.target.value })} placeholder="https://maps.app.goo.gl/…" className={inputCls} /></F>
              <F label="“Ask for reviews” link"><input value={s.social.googleReview} onChange={(e) => up("social", { googleReview: e.target.value })} placeholder="https://g.page/r/…/review" className={inputCls} /></F>
            </div>
            <p className="mt-3 text-xs text-muted">Google Business Profile → Ask for reviews → copy link. Adds “Review us on Google” to the Reviews page and footer, and links your Maps listing to this website for Google.</p>
          </Card>
        </div>
      )}

      {tab === "Shipping" && (
        <Card title="Shipping rules">
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Flat shipping fee (₹)"><input type="number" min={0} value={s.shipping.flatRate} onChange={(e) => up("shipping", { flatRate: Number(e.target.value) })} className={inputCls} /></F>
            <F label="Free shipping above (₹, 0 = off)"><input type="number" min={0} value={s.shipping.freeAbove} onChange={(e) => up("shipping", { freeAbove: Number(e.target.value) })} className={inputCls} /></F>
            <F label="Short delivery note (shown on product pages)" cls="sm:col-span-2"><textarea rows={2} value={s.shipping.note} onChange={(e) => up("shipping", { note: e.target.value })} className={inputCls} /></F>
          </div>
          <p className="mt-3 text-xs text-muted">Applied to every order at checkout. Keep the fee at 0 for free shipping. Write the full terms under Policies → Shipping policy.</p>
        </Card>
      )}

      {tab === "Size chart" && (
        <Card title="Default size chart">
          <p className="mb-4 text-sm text-muted">Shown beside the size options on every product that doesn’t have its own chart. Products can override this in Admin → Products → Size chart.</p>
          <SizeChartEditor value={s.sizeChart} onChange={(v) => setS((p) => ({ ...p, sizeChart: v }))} />
        </Card>
      )}

      {tab === "Banners" && (
        <div className="space-y-6">
          <p className="text-sm text-muted">Promotional banners appear on the homepage — one after the collections and one before Latest arrivals. Turn them on or off any time.</p>
          {s.promos.map((b, i) => (
            <Card key={i} title={`Banner ${i + 1} — ${b.placement === "after-collections" ? "after collections" : "before latest arrivals"}`}
              action={<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={b.enabled} onChange={(e) => setPromo(i, { enabled: e.target.checked })} className="accent-deep" /> Show on homepage</label>}>
              <div className="grid gap-5 md:grid-cols-[200px_1fr]">
                <div><SingleImageField folder="content" defaultValue={b.image} onChange={(u) => setPromo(i, { image: u })} aspect="aspect-[4/5]" /><p className="mt-1 text-[11px] text-muted">Portrait or square photo</p></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <F label="Small heading"><input value={b.eyebrow} onChange={(e) => setPromo(i, { eyebrow: e.target.value })} className={inputCls} /></F>
                  <F label="Headline"><input value={b.title} onChange={(e) => setPromo(i, { title: e.target.value })} placeholder="e.g. Festive offer" className={inputCls} /></F>
                  <F label="Text" cls="sm:col-span-2"><textarea rows={2} value={b.subtitle} onChange={(e) => setPromo(i, { subtitle: e.target.value })} className={inputCls} /></F>
                  <F label="Button text"><input value={b.ctaLabel} onChange={(e) => setPromo(i, { ctaLabel: e.target.value })} className={inputCls} /></F>
                  <F label="Button link"><input value={b.ctaHref} onChange={(e) => setPromo(i, { ctaHref: e.target.value })} placeholder="/shop" className={inputCls} /></F>
                  <F label="Position"><select value={b.placement} onChange={(e) => setPromo(i, { placement: e.target.value as PromoBanner["placement"] })} className={inputCls}><option value="after-collections">After collections</option><option value="before-latest">Before latest arrivals</option></select></F>
                  <F label="Style"><select value={b.theme} onChange={(e) => setPromo(i, { theme: e.target.value as PromoBanner["theme"] })} className={inputCls}><option value="dark">Deep teal</option><option value="light">Ivory</option></select></F>
                </div>
              </div>
              {b.enabled && !b.title.trim() && <p className="mt-3 text-xs text-amber-700">Add a headline — banners without one stay hidden.</p>}
            </Card>
          ))}
        </div>
      )}

      {tab === "About page" && (
        <div className="space-y-6">
          <Card title="About page">
            <div className="grid gap-5 md:grid-cols-[200px_1fr]">
              <SingleImageField folder="content" defaultValue={s.about.image} onChange={(u) => up("about", { image: u })} />
              <div className="space-y-3">
                <F label="Small heading"><input value={s.about.eyebrow} onChange={(e) => up("about", { eyebrow: e.target.value })} className={inputCls} /></F>
                <F label="Heading"><input value={s.about.title} onChange={(e) => up("about", { title: e.target.value })} className={inputCls} /></F>
                <F label="Introduction"><textarea rows={6} value={s.about.intro} onChange={(e) => up("about", { intro: e.target.value })} className={inputCls} /></F>
                <F label="Pricing & kits"><textarea rows={3} value={s.about.pricing} onChange={(e) => up("about", { pricing: e.target.value })} className={inputCls} /></F>
              </div>
            </div>
          </Card>
          <Card title="Our journey (timeline)" action={<button type="button" disabled={s.about.milestones.length >= 6} onClick={() => up("about", { milestones: [...s.about.milestones, { year: "", title: "", body: "" }] })} className={btnSecondary}><Plus size={14} /> Add</button>}>
            <div className="space-y-3">
              {s.about.milestones.map((m, i) => {
                const setM = (v: Partial<typeof m>) => up("about", { milestones: s.about.milestones.map((x, j) => (j === i ? { ...x, ...v } : x)) });
                return (
                  <div key={i} className="grid gap-2 rounded-md border border-line p-3 sm:grid-cols-[120px_200px_1fr_auto]">
                    <input value={m.year} onChange={(e) => setM({ year: e.target.value })} placeholder="Year" className={inputCls} />
                    <input value={m.title} onChange={(e) => setM({ title: e.target.value })} placeholder="Title" className={inputCls} />
                    <input value={m.body} onChange={(e) => setM({ body: e.target.value })} placeholder="Short description" className={inputCls} />
                    <button type="button" onClick={() => up("about", { milestones: s.about.milestones.filter((_, j) => j !== i) })} className="p-2 text-danger" aria-label="Remove"><Trash2 size={15} /></button>
                  </div>
                );
              })}
            </div>
          </Card>
          <Card title="Our promise (highlights)" action={<button type="button" disabled={s.about.pillars.length >= 6} onClick={() => up("about", { pillars: [...s.about.pillars, { title: "", body: "" }] })} className={btnSecondary}><Plus size={14} /> Add</button>}>
            <div className="space-y-3">
              {s.about.pillars.map((pl, i) => (
                <div key={i} className="grid gap-2 rounded-md border border-line p-3 sm:grid-cols-[200px_1fr_auto]">
                  <input value={pl.title} onChange={(e) => up("about", { pillars: s.about.pillars.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} placeholder="Title" className={inputCls} />
                  <input value={pl.body} onChange={(e) => up("about", { pillars: s.about.pillars.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)) })} placeholder="Short description" className={inputCls} />
                  <button type="button" onClick={() => up("about", { pillars: s.about.pillars.filter((_, j) => j !== i) })} className="p-2 text-danger" aria-label="Remove"><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === "Policies" && (
        <div className="space-y-6">
          <p className="text-sm text-muted">Write each policy in plain text — blank lines start a new paragraph. Empty policies show a short “being finalised, please contact us” note instead.</p>
          {(Object.keys(POLICY_LABELS) as PolicyKey[]).map((k) => (
            <Card key={k} title={POLICY_LABELS[k]} action={<a href={`/policies/${k}`} target="_blank" className="text-xs text-aqua-teal hover:underline">View page ↗</a>}>
              <textarea rows={8} value={s.policies[k]} onChange={(e) => setS((p) => ({ ...p, policies: { ...p.policies, [k]: e.target.value } }))} className={inputCls} />
            </Card>
          ))}
        </div>
      )}

      {tab === "Testimonials" && (
        <Card title="Client testimonials" action={<button type="button" onClick={() => setS((p) => ({ ...p, testimonials: [...p.testimonials, { name: "", location: "", quote: "" }] }))} className={btnSecondary}><Plus size={14} /> Add</button>}>
          {s.testimonials.length === 0 && <p className="text-sm text-muted">No testimonials yet — the section stays hidden until you add one. Only use genuine customer quotes.</p>}
          <div className="space-y-4">
            {s.testimonials.map((t, i) => (
              <div key={i} className="grid gap-3 rounded-md border border-line p-4 sm:grid-cols-[1fr_1fr_auto]">
                <input value={t.name} onChange={(e) => setS((p) => ({ ...p, testimonials: p.testimonials.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) }))} placeholder="Customer name" className={inputCls} />
                <input value={t.location} onChange={(e) => setS((p) => ({ ...p, testimonials: p.testimonials.map((x, j) => (j === i ? { ...x, location: e.target.value } : x)) }))} placeholder="City" className={inputCls} />
                <button type="button" onClick={() => setS((p) => ({ ...p, testimonials: p.testimonials.filter((_, j) => j !== i) }))} className="p-2 text-danger" aria-label="Remove"><Trash2 size={16} /></button>
                <textarea value={t.quote} rows={2} onChange={(e) => setS((p) => ({ ...p, testimonials: p.testimonials.map((x, j) => (j === i ? { ...x, quote: e.target.value } : x)) }))} placeholder="What they said" className={cn(inputCls, "sm:col-span-3")} />
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === "SEO" && (
        <Card title="Homepage search listing">
          <div className="space-y-4">
            <F label={`Title (${s.seo.title.length}/65)`}><input maxLength={70} value={s.seo.title} onChange={(e) => up("seo", { title: e.target.value })} className={inputCls} /></F>
            <F label={`Description (${s.seo.description.length}/160)`}><textarea rows={3} maxLength={170} value={s.seo.description} onChange={(e) => up("seo", { description: e.target.value })} className={inputCls} /></F>
            <div className="rounded-md bg-ivory/50 p-4"><p className="text-lg text-[#1a0dab]">{s.seo.title}</p><p className="mt-1 text-sm text-muted">{s.seo.description}</p></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <F label="Google Search Console code"><input value={s.seo.googleVerification} onChange={(e) => up("seo", { googleVerification: e.target.value.replace(/.*content="([^"]+)".*/, "$1").trim() })} placeholder="Paste the HTML tag or just the code" className={inputCls} /></F>
              <F label="Bing Webmaster code"><input value={s.seo.bingVerification} onChange={(e) => up("seo", { bingVerification: e.target.value.replace(/.*content="([^"]+)".*/, "$1").trim() })} placeholder="Paste the HTML tag or just the code" className={inputCls} /></F>
            </div>
            <F label="Search keywords (comma separated)"><textarea rows={3} value={s.seo.keywords} onChange={(e) => up("seo", { keywords: e.target.value })} className={inputCls} /></F>
          </div>
        </Card>
      )}
      {tab === "SEO" && (
        <Card title="Business listing for Google">
          <p className="mb-4 text-sm text-muted">Helps Google show the boutique for local searches like “boutique in Madurai”.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Street / area" cls="sm:col-span-2"><input value={s.seo.address.street} onChange={(e) => up("seo", { address: { ...s.seo.address, street: e.target.value } })} className={inputCls} /></F>
            <F label="City"><input value={s.seo.address.city} onChange={(e) => up("seo", { address: { ...s.seo.address, city: e.target.value } })} className={inputCls} /></F>
            <F label="State"><input value={s.seo.address.region} onChange={(e) => up("seo", { address: { ...s.seo.address, region: e.target.value } })} className={inputCls} /></F>
            <F label="PIN code"><input value={s.seo.address.postalCode} onChange={(e) => up("seo", { address: { ...s.seo.address, postalCode: e.target.value } })} className={inputCls} /></F>
            <F label="Year founded"><input value={s.seo.foundingDate} onChange={(e) => up("seo", { foundingDate: e.target.value })} className={inputCls} /></F>
          </div>
        </Card>
      )}
    </form>
  );
}
