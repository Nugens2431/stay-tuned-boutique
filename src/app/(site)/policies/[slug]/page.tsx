import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { getSettings, POLICY_KEYS, type PolicyKey } from "@/lib/settings";
import { formatINR } from "@/lib/utils";

const TITLES: Record<PolicyKey, string> = {
  shipping: "Shipping Policy", refund: "Returns & Refunds Policy", exchange: "Exchange Policy", privacy: "Privacy Policy", terms: "Terms of Service",
};

type Props = { params: Promise<{ slug: string }> };
export const revalidate = 300;
export function generateStaticParams() { return POLICY_KEYS.map((slug) => ({ slug })); }

const isPolicy = (s: string): s is PolicyKey => (POLICY_KEYS as readonly string[]).includes(s);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isPolicy(slug)) return {};
  return { title: TITLES[slug], description: `${TITLES[slug]} for Stay Tuned Boutique, Madurai — shipping, payments and order terms.`, alternates: { canonical: `/policies/${slug}` } };
}

export default async function PolicyPage({ params }: Props) {
  const { slug } = await params;
  if (!isPolicy(slug)) notFound();
  const s = await getSettings();
  const body = s.policies[slug].trim();
  const paragraphs = body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const showRates = slug === "shipping" && (s.shipping.flatRate > 0 || s.shipping.freeAbove > 0);

  return (
    <div className="container-x max-w-3xl py-10 lg:py-14">
      <Breadcrumbs items={[{ name: TITLES[slug] }]} />
      <h1 className="mt-10 text-5xl">{TITLES[slug]}</h1>
      <div className="gold-rule mt-5" />
      <div className="prose-stb mt-8">
        {showRates && (
          <p className="border-l-2 border-gold bg-ivory/60 px-4 py-3 text-sm">
            {s.shipping.flatRate > 0 ? `Shipping: ${formatINR(s.shipping.flatRate * 100)} per order` : "Shipping is free"}
            {s.shipping.freeAbove > 0 && ` · free on orders above ${formatINR(s.shipping.freeAbove * 100)}`}.
          </p>
        )}
        {paragraphs.length ? paragraphs.map((p, i) => {
          // a short first line followed by text reads as a section heading
          const [first, ...rest] = p.split("\n");
          return rest.length && first.length <= 60 && !/[.:]$/.test(first)
            ? <section key={i}><h2 className="mt-8 font-serif text-2xl text-deep">{first}</h2><p className="mt-2 whitespace-pre-line">{rest.join("\n")}</p></section>
            : <p key={i} className="whitespace-pre-line">{p}</p>;
        }) : (
          <p>Our {TITLES[slug].toLowerCase()} is being finalised. For any questions, please <Link href="/contact" className="underline">contact us</Link>{s.contact.whatsapp && " or message us on WhatsApp"} — we’re happy to help.</p>
        )}
      </div>
      <nav className="mt-12 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-6 text-[11px] uppercase tracking-[0.18em]" aria-label="Policies">
        {POLICY_KEYS.filter((k) => k !== slug).map((k) => <Link key={k} href={`/policies/${k}`} className="text-deep hover:text-aqua-teal">{TITLES[k]}</Link>)}
      </nav>
    </div>
  );
}
