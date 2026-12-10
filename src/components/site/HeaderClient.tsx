"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Search, ShoppingBag, X, ChevronDown } from "lucide-react";
import { useCart } from "./CartProvider";
import { cn } from "@/lib/utils";

type Cat = { name: string; slug: string };

export function HeaderClient({ categories, children }: { categories: Cat[]; children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState(false);
  const { count, setDrawerOpen, ready } = useCart();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => { setOpen(false); setSearch(false); }, [pathname]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);

  const nav = (cls: string) => cn("link-underline text-[12px] font-medium uppercase tracking-[0.2em] text-deep", cls);

  return (
    <header data-scrolled={scrolled} className={cn("group sticky top-0 z-40 border-b transition-all duration-500",
      scrolled ? "border-line bg-ivory-light/95 backdrop-blur" : "border-transparent bg-ivory-light")}>
      <div className="container-x flex items-center gap-6 py-2.5 lg:gap-10">
        {children}
        <nav className="hidden flex-1 items-center justify-center gap-7 whitespace-nowrap xl:flex 2xl:gap-9" aria-label="Primary">
          <Link href="/collections/maxi-dresses" className={nav("")}>Maxi Dresses</Link>
          <Link href="/shop" className={nav("")}>Shop</Link>
          <div className="group/menu relative">
            <Link href="/collections" className={nav("flex items-center gap-1")}>Collections <ChevronDown size={13} /></Link>
            <div className="invisible absolute left-1/2 top-full z-50 w-60 -translate-x-1/2 pt-4 opacity-0 transition duration-300 group-hover/menu:visible group-hover/menu:opacity-100 group-focus-within/menu:visible group-focus-within/menu:opacity-100">
              <div className="border border-line bg-white p-2 shadow-[0_20px_40px_-20px_rgba(6,70,78,0.35)]">
                {categories.map((c) => (
                  <Link key={c.slug} href={`/collections/${c.slug}`} className="block px-4 py-2.5 font-serif text-lg text-deep transition hover:bg-ivory hover:text-aqua-teal">{c.name}</Link>
                ))}
              </div>
            </div>
          </div>
          <Link href="/custom-orders" className={nav("")}>Custom Orders</Link>
          <Link href="/about" className={nav("")}>About</Link>
          <Link href="/reviews" className={nav("")}>Reviews</Link>
          <Link href="/contact" className={nav("")}>Contact</Link>
        </nav>
        <div className="ml-auto flex items-center gap-1 sm:gap-3 xl:ml-0">
          <button onClick={() => setSearch((v) => !v)} className="p-2 text-deep" aria-label="Search" aria-expanded={search}><Search size={20} strokeWidth={1.4} /></button>
          <button onClick={() => setDrawerOpen(true)} className="relative p-2 text-deep" aria-label={`Shopping bag, ${count} items`}>
            <ShoppingBag size={21} strokeWidth={1.4} />
            {ready && count > 0 && <span className="absolute right-0 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-gold px-1 text-[10px] font-semibold text-rich">{count}</span>}
          </button>
          <button onClick={() => setOpen(true)} className="-mr-2 p-2 text-deep xl:hidden" aria-label="Open menu" aria-expanded={open}><Menu size={22} strokeWidth={1.4} /></button>
        </div>
      </div>

      {search && (
        <form className="container-x pb-4" onSubmit={(e) => {
          e.preventDefault();
          const q = new FormData(e.currentTarget).get("q")?.toString().trim();
          if (q) router.push(`/shop?q=${encodeURIComponent(q)}`);
        }}>
          <input name="q" autoFocus placeholder="Search kurtis, Anarkalis, fabrics…" className="field" aria-label="Search products" />
        </form>
      )}

      {/* mobile drawer */}
      <div className={cn("fixed inset-0 z-50 xl:hidden", open ? "visible" : "invisible")} aria-hidden={!open}>
        <div onClick={() => setOpen(false)} className={cn("absolute inset-0 bg-rich/50 transition-opacity duration-300", open ? "opacity-100" : "opacity-0")} />
        <div className={cn("absolute inset-y-0 right-0 flex w-[86%] max-w-sm flex-col bg-ivory-light transition-transform duration-500 ease-[var(--ease-luxe)]", open ? "translate-x-0" : "translate-x-full")}>
          <div className="flex items-center justify-between border-b border-line px-6 py-5">
            <span className="eyebrow">Menu</span>
            <button onClick={() => setOpen(false)} aria-label="Close menu" className="p-1 text-deep"><X size={22} strokeWidth={1.4} /></button>
          </div>
          <nav className="flex-1 overflow-y-auto px-6 py-6">
            {[["Maxi Dresses", "/collections/maxi-dresses"], ["Shop all", "/shop"], ["Custom orders", "/custom-orders"]].map(([l, h]) => (
              <Link key={h} href={h} className="block border-b border-line py-4 font-serif text-2xl text-deep">{l}</Link>
            ))}
            <p className="eyebrow mt-8 mb-2">Collections</p>
            {categories.map((c) => (
              <Link key={c.slug} href={`/collections/${c.slug}`} className="block py-2.5 font-serif text-xl text-deep/90">{c.name}</Link>
            ))}
            <div className="mt-8 space-y-3 border-t border-line pt-6">
              {[["About", "/about"], ["Reviews", "/reviews"], ["Contact", "/contact"]].map(([l, h]) => (
                <Link key={h} href={h} className="block text-[12px] font-medium uppercase tracking-[0.2em] text-deep">{l}</Link>
              ))}
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
}
