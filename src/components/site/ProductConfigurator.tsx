"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Minus, Plus, Ruler, SlidersHorizontal } from "lucide-react";
import { useCart } from "./CartProvider";
import { MeasurementFields } from "./MeasurementFields";
import { SizeChart } from "./SizeChart";
import { OptionGroups, optionsUnitPrice, firstMissing } from "./OptionGroups";
import { initialOptions, isFreeText, isMulti, isOptionVisible } from "@/lib/options";
import { CUSTOM_SIZE } from "@/lib/cart-types";
import { MEASUREMENT_FIELDS } from "@/lib/site";
import type { CustomOptionGroup, Measurements, SizeChartTable } from "@/db/schema";
import { cn, whatsappLink } from "@/lib/utils";
import { Price, useMoney } from "@/components/site/Currency";

/** Public product data only — internal stock counts are never sent to the browser. */
export type ConfiguratorProduct = {
  id: string; name: string; slug: string; price: number; image?: string; sizes: string[]; soldOutSizes: string[]; isSoldOut: boolean;
  madeToOrder: boolean; leadTimeDays: number | null; customOptions: CustomOptionGroup[]; allowCustomMeasurements: boolean; allowNote: boolean;
};

export function ProductConfigurator({ product, whatsapp, productUrl, sizeChart, onAdded, compact }: {
  product: ConfiguratorProduct; whatsapp: string; productUrl: string; sizeChart: SizeChartTable | null;
  /** Called after a successful add (quick view closes itself). */
  onAdded?: () => void; compact?: boolean;
}) {
  const { add, setDrawerOpen } = useCart();
  const router = useRouter();
  const [size, setSize] = useState<string>();
  const [options, setOptions] = useState<Record<string, string>>(() => initialOptions(product.customOptions));
  const [measurements, setMeasurements] = useState<Measurements>({});
  const [note, setNote] = useState("");
  const [qty, setQty] = useState(1);
  const [error, setError] = useState("");
  const [missing, setMissing] = useState<string>();
  /** Customisation (note + add-ons) stays folded until the customer opens it. */
  const [customOpen, setCustomOpen] = useState(false);

  const sizes = [...product.sizes, ...(product.allowCustomMeasurements ? [CUSTOM_SIZE] : [])];
  const isCustom = size === CUSTOM_SIZE;
  const unit = useMemo(() => optionsUnitPrice(product.price, product.customOptions, options), [options, product]);
  
  function validate() {
    if (sizes.length && !size) return "Please choose a size.";
    if (isCustom && !measurements.bust?.trim()) return "Please enter at least your bust measurement.";
    const m = firstMissing(product.customOptions, options);
    setMissing(m?.name);
    if (m) setCustomOpen(true); // a required option lives inside the fold — open it so the customer sees it
    if (m) return `Please ${isFreeText(m) ? "enter" : m.type === "select" ? "select" : isMulti(m) ? "tick" : "choose"} ${m.name.toLowerCase()}.`;
    return "";
  }

  function addToBag(buyNow = false) {
    const e = validate();
    setError(e);
    if (e) return;
    add({
      productId: product.id, name: product.name, slug: product.slug, image: product.image, unitPrice: unit,
      size, options, measurements: isCustom ? measurements : undefined, note: product.allowNote ? note.trim() || undefined : undefined, quantity: qty,
    });
    onAdded?.();
    if (buyNow) { setDrawerOpen(false); router.push("/checkout"); }
  }

  /** Prefilled WhatsApp message with the customer's current selections. */
  const waMessage = useMemo(() => {
    const lines = [`Hello, I am interested in ${product.name}.`, ""];
    if (sizes.length) lines.push(`Selected Size: ${size ?? "Not selected yet"}`);
    for (const g of product.customOptions) {
      if (isOptionVisible(g, options, product.customOptions) && options[g.name]) lines.push(`${g.name}: ${options[g.name]}`);
    }
    if (isCustom) {
      const m = MEASUREMENT_FIELDS.filter((f) => measurements[f.key]).map((f) => `${f.label} ${measurements[f.key]}`);
      if (m.length) lines.push(`Measurements (inches): ${m.join(", ")}`);
    }
    if (note.trim()) lines.push(`Customisation: ${note.trim()}`);
    lines.push("", `Product link: ${productUrl}`, "", "I would like to know more about this product.");
    return lines.join("\n");
  }, [product, sizes.length, size, options, isCustom, measurements, note, productUrl]);

  const { fmt } = useMoney();
  const extra = unit - product.price;
  const customSummary = extra > 0 ? `+${fmt(extra)}` : note.trim() ? "Note added" : "Add-ons & changes";

  const noteBox = product.allowNote ? (
    <label className="block">
          <span className="label">Customization box <span className="normal-case tracking-normal text-muted/70">(optional)</span></span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={compact ? 3 : 4} maxLength={500} className="field"
            placeholder="Tell us any changes — neckline, sleeve, length, colour, fit…" />
        </label>
  ) : null;

  return (
    <div className={compact ? "space-y-6" : "space-y-8"}>
      {sizes.length > 0 && (
        <fieldset>
          <div className="flex items-center justify-between gap-4">
            <legend className="label mb-0">Size {size && <span className="ml-1 normal-case tracking-normal text-deep">— {size}</span>}</legend>
            <SizeChart chart={sizeChart} />
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {sizes.map((s) => {
              const out = product.soldOutSizes.includes(s);
              return (
                <button key={s} type="button" disabled={out || product.isSoldOut} onClick={() => { setSize(s); setError(""); }} aria-pressed={size === s}
                  title={out ? "Sold out" : undefined} aria-label={out ? `${s} — sold out` : s}
                  className={cn("relative min-h-11 min-w-12 border px-3.5 py-2.5 text-xs uppercase tracking-[0.12em] transition",
                    size === s ? "border-deep bg-deep text-ivory" : "border-line bg-white text-deep hover:border-deep",
                    out && "cursor-not-allowed border-line bg-ivory/60 text-muted/60 line-through hover:border-line",
                    s === CUSTOM_SIZE && "inline-flex items-center gap-2 normal-case tracking-normal")}>
                  {s === CUSTOM_SIZE && <Ruler size={14} />}{s}
                </button>
              );
            })}
          </div>
          {product.soldOutSizes.some((s) => sizes.includes(s)) && <p className="mt-2 text-xs text-muted">Crossed-out sizes are sold out.</p>}
        </fieldset>
      )}

      {isCustom && (
        <div className="border border-gold/50 bg-ivory/60 p-5">
          <p className="mb-4 font-serif text-xl text-deep">Your measurements</p>
          <MeasurementFields value={measurements} onChange={setMeasurements} />
        </div>
      )}

      {(noteBox || product.customOptions.length > 0) && (
        <div className="border border-line bg-white">
          <button type="button" onClick={() => setCustomOpen((o) => !o)} aria-expanded={customOpen} aria-controls={`custom-${product.id}`}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left">
            <span className="flex items-center gap-2.5 text-[12px] font-medium uppercase tracking-[0.18em] text-deep">
              <SlidersHorizontal size={15} className="text-gold" /> Customise this piece
            </span>
            <span className="flex items-center gap-2 text-xs text-muted">
              {customSummary}
              <ChevronDown size={16} className={cn("text-deep transition-transform", customOpen && "rotate-180")} />
            </span>
          </button>
          {customOpen && (
            <div id={`custom-${product.id}`} className="space-y-6 border-t border-line px-4 pb-5 pt-5">
              {product.customOptions.length > 0 && (
                <OptionGroups groups={product.customOptions} value={options} onChange={(v) => { setOptions(v); setMissing(undefined); setError(""); }} missing={missing} />
              )}
              {noteBox}
            </div>
          )}
        </div>
      )}

      <div className="space-y-3 border-t border-line pt-7">
        {unit !== product.price && <p className="flex items-baseline justify-between text-sm text-muted">Total with your options <Price paise={unit} className="font-serif text-2xl text-deep" /></p>}
        <div className="flex items-stretch gap-3">
          <div className="flex items-center border border-line bg-white">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="px-3 py-3 text-deep" aria-label="Decrease quantity"><Minus size={14} /></button>
            <span className="w-8 text-center text-sm" aria-live="polite">{qty}</span>
            <button type="button" onClick={() => setQty((q) => Math.min(10, q + 1))} className="px-3 py-3 text-deep" aria-label="Increase quantity"><Plus size={14} /></button>
          </div>
          <button type="button" disabled={product.isSoldOut} onClick={() => addToBag()} className="btn-primary flex-1">{product.isSoldOut ? "Sold out" : "Add to bag"}</button>
        </div>
        {!product.isSoldOut && <button type="button" onClick={() => addToBag(true)} className="btn-gold w-full">Buy now</button>}
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        {whatsapp && (
          <a href={whatsappLink(whatsapp, waMessage)} target="_blank" rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2.5 border border-deep px-6 py-3.5 text-[12px] font-medium uppercase tracking-[0.18em] text-deep transition hover:bg-deep hover:text-ivory">
            <svg viewBox="0 0 32 32" width="18" height="18" fill="currentColor" aria-hidden="true" className="text-[#25D366]"><path d="M16 3C9 3 3.3 8.7 3.3 15.7c0 2.5.7 4.9 2 7L3 29l6.5-2.2c2 1.1 4.2 1.6 6.5 1.6 7 0 12.7-5.7 12.7-12.7S23 3 16 3zm5.8 15.3c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.3-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.8 5 .8.4 1.4.6 1.9.7.8.3 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.8.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z" /></svg>
            Talk to a designer
          </a>
        )}
        <div className="space-y-1 text-xs text-muted">
          {product.madeToOrder && product.leadTimeDays ? <p>Made to order — dispatched in about {product.leadTimeDays} days.</p> : null}
          {isCustom && <p>Custom-stitched pieces are made for you.</p>}
        </div>
      </div>
    </div>
  );
}
