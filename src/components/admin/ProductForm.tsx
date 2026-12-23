"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { Plus, Trash2, X } from "lucide-react";
import { saveProduct, type ProductPayload } from "@/app/admin/actions/products";
import { ImageManager, type Img } from "./ImageManager";
import { SizeChartEditor } from "./SizeChartEditor";
import { Card, btnPrimary, btnSecondary, inputCls } from "./ui";
import { slugify, cn } from "@/lib/utils";
import { DRESS_ADDONS, KIDS_SIZES, SAREE_OPTIONS } from "@/lib/option-presets";
import type { CustomOptionGroup } from "@/db/schema";

const toRupees = (g: CustomOptionGroup): Group => ({ ...g, choices: g.choices.map((c) => ({ ...c, priceDelta: c.priceDelta / 100 })) });

/** One-click option templates (prices editable per product). */
const OPTION_PRESETS: { label: string; groups: () => Group[] }[] = [
  { label: "Dress add-ons", groups: () => [toRupees(DRESS_ADDONS)] },
  { label: "Saree blouse & wrap", groups: () => SAREE_OPTIONS.map(toRupees) },
];

const PRESET_SIZES = ["XXXS", "XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL", "4XL", "5XL", "Free size"];
type Group = { name: string; required: boolean; hint?: string; type?: "chips" | "select" | "text" | "checkboxes"; placeholder?: string; showIf?: { group: string; choice: string } | null; choices: { label: string; priceDelta: number | string }[] };

export type ProductFormValue = Omit<ProductPayload, "images" | "customOptions"> & { images: Img[]; customOptions: Group[] };

export function ProductForm({ initial, categories }: { initial: ProductFormValue; categories: { id: string; name: string }[] }) {
  const [v, setV] = useState<ProductFormValue>(initial);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const [sizeInput, setSizeInput] = useState("");
  const [state, action, pending] = useActionState(saveProduct, { error: "" });
  const set = <K extends keyof ProductFormValue>(k: K, val: ProductFormValue[K]) => setV((p) => ({ ...p, [k]: val }));
  const setGroup = (i: number, g: Partial<Group>) => set("customOptions", v.customOptions.map((x, j) => (j === i ? { ...x, ...g } : x)));
  /** Renames a group or choice and keeps "show only when" links pointing at it. */
  const renameGroup = (i: number, name: string) => {
    const old = v.customOptions[i].name;
    set("customOptions", v.customOptions.map((x, j) => j === i ? { ...x, name } : x.showIf?.group === old ? { ...x, showIf: { ...x.showIf, group: name } } : x));
  };
  const renameChoice = (i: number, ci: number, label: string) => {
    const g = v.customOptions[i], old = g.choices[ci].label;
    set("customOptions", v.customOptions.map((x, j) => j === i ? { ...x, choices: x.choices.map((c, k) => (k === ci ? { ...c, label } : c)) }
      : x.showIf?.group === g.name && x.showIf.choice === old ? { ...x, showIf: { ...x.showIf, choice: label } } : x));
  };
  const sizes = v.sizes ?? [];
  const toggleSize = (s: string) => set("sizes", sizes.includes(s) ? sizes.filter((x) => x !== s) : [...sizes, s]);

  const payload = JSON.stringify({ ...v, slug: v.slug || undefined, categoryId: v.categoryId || null,
    customOptions: v.customOptions.map((g) => ({ ...g, type: g.type ?? "chips", showIf: g.showIf?.group && g.showIf.choice ? g.showIf : null,
      choices: g.type === "text" ? [] : g.choices.filter((c) => c.label.trim()).map((c) => ({ label: c.label, priceDelta: Number(c.priceDelta) || 0 })) }))
      .filter((g) => g.name.trim() && (g.type === "select" || g.type === "text" ? true : g.choices.length)) });

  const field = (label: string, el: React.ReactNode, hint?: string, cls?: string) => (
    <label className={cn("block", cls)}><span className="label">{label}</span>{el}{hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}</label>
  );

  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <input type="hidden" name="payload" value={payload} />
      <div className="space-y-6">
        <Card title="Basic information">
          <div className="grid gap-4 sm:grid-cols-2">
            {field("Product name *", <input required value={v.name} onChange={(e) => { set("name", e.target.value); if (!slugTouched) set("slug", slugify(e.target.value)); }} className={inputCls} />, undefined, "sm:col-span-2")}
            {field("URL slug", <input value={v.slug ?? ""} onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value)); }} className={inputCls} />, `/product/${v.slug || "…"}`)}
            {field("SKU", <input value={v.sku ?? ""} onChange={(e) => set("sku", e.target.value)} className={inputCls} />)}
            {field("Short description", <textarea rows={2} maxLength={300} value={v.shortDescription ?? ""} onChange={(e) => set("shortDescription", e.target.value)} className={inputCls} />, "Shown near the price and in search results.", "sm:col-span-2")}
            {field("Full description", <textarea rows={7} value={v.description ?? ""} onChange={(e) => set("description", e.target.value)} className={inputCls} />, undefined, "sm:col-span-2")}
            {field("Details & care", <textarea rows={4} value={v.details ?? ""} onChange={(e) => set("details", e.target.value)} placeholder={"Fabric: Georgette\nCare: Dry clean only"} className={inputCls} />, "One point per line.", "sm:col-span-2")}
            {field("Fabric", <input value={v.fabric ?? ""} onChange={(e) => set("fabric", e.target.value)} className={inputCls} />)}
            {field("Occasion", <input value={v.occasion ?? ""} onChange={(e) => set("occasion", e.target.value)} className={inputCls} />)}
          </div>
        </Card>

        <Card title="Images"><ImageManager value={v.images} onChange={(images) => set("images", images)} /></Card>

        <Card title="Pricing & inventory">
          <div className="grid gap-4 sm:grid-cols-3">
            {field("Price (₹) *", <input required type="number" min={1} step="1" value={v.price as number} onChange={(e) => set("price", e.target.value as unknown as number)} className={inputCls} />)}
            {field("Compare-at price (₹)", <input type="number" min={0} step="1" value={(v.compareAtPrice as number) ?? ""} onChange={(e) => set("compareAtPrice", (e.target.value || null) as unknown as number)} className={inputCls} />, "Shows a strike-through & % off.")}
            {field("Stock (internal)", <input type="number" min={0} value={v.stock as number} onChange={(e) => set("stock", e.target.value as unknown as number)} className={inputCls} />, "For your records only — never shown to customers.")}
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="flex items-start gap-3 rounded-md border border-line p-3">
              <input type="checkbox" checked={v.madeToOrder} onChange={(e) => set("madeToOrder", e.target.checked)} className="mt-0.5 h-4 w-4 accent-deep" />
              <span><span className="block text-sm font-medium text-deep">Made to order</span><span className="text-xs text-muted">Stitched after purchase; shows the lead time if you set one.</span></span>
            </label>
            <label className={cn("flex items-start gap-3 rounded-md border p-3", v.isSoldOut ? "border-danger/40 bg-danger/5" : "border-line")}>
              <input type="checkbox" checked={v.isSoldOut ?? false} onChange={(e) => set("isSoldOut", e.target.checked)} className="mt-0.5 h-4 w-4 accent-deep" />
              <span><span className="block text-sm font-medium text-deep">Mark as Sold Out</span><span className="text-xs text-muted">Shows “Sold out” and stops orders. Stock numbers are never displayed.</span></span>
            </label>
            {v.madeToOrder && field("Lead time (days)", <input type="number" min={1} value={(v.leadTimeDays as number) ?? ""} onChange={(e) => set("leadTimeDays", (e.target.value || null) as unknown as number)} className={inputCls} />)}
          </div>
        </Card>

        <Card title="Sizes & customisation">
          <p className="label">Standard sizes</p>
          <div className="flex flex-wrap gap-2">
            {[...new Set([...PRESET_SIZES, ...sizes.filter((s) => !KIDS_SIZES.includes(s))])].map((s) => (
              <button type="button" key={s} onClick={() => toggleSize(s)} className={cn("rounded-md border px-3 py-1.5 text-sm", sizes.includes(s) ? "border-deep bg-deep text-ivory" : "border-line bg-white text-deep")}>{s}</button>
            ))}
            <div className="flex">
              <input value={sizeInput} onChange={(e) => setSizeInput(e.target.value)} placeholder="Add size" className="w-28 rounded-l-md border border-line px-3 py-1.5 text-sm"
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (sizeInput.trim()) { toggleSize(sizeInput.trim()); setSizeInput(""); } } }} />
              <button type="button" onClick={() => { if (sizeInput.trim()) { toggleSize(sizeInput.trim()); setSizeInput(""); } }} className="rounded-r-md border border-l-0 border-line bg-ivory px-2"><Plus size={14} /></button>
            </div>
          </div>
          <p className="label mt-4">Kids sizes (by age)</p>
          <div className="flex flex-wrap gap-2">
            {KIDS_SIZES.map((s) => (
              <button type="button" key={s} onClick={() => toggleSize(s)} className={cn("rounded-md border px-3 py-1.5 text-sm", sizes.includes(s) ? "border-deep bg-deep text-ivory" : "border-line bg-white text-deep")}>{s}</button>
            ))}
          </div>
          {sizes.length > 0 && (
            <div className="mt-4">
              <p className="label">Sold-out sizes <span className="normal-case tracking-normal text-muted/70">— click to cross out a size on the website</span></p>
              <div className="flex flex-wrap gap-2">
                {sizes.map((s) => {
                  const out = (v.soldOutSizes ?? []).includes(s);
                  return <button type="button" key={s} onClick={() => set("soldOutSizes", out ? (v.soldOutSizes ?? []).filter((x) => x !== s) : [...(v.soldOutSizes ?? []), s])}
                    className={cn("rounded-md border px-3 py-1.5 text-sm", out ? "border-danger/50 bg-danger/10 text-danger line-through" : "border-line bg-white text-deep")}>{s}</button>;
                })}
              </div>
            </div>
          )}
          <div className="mt-5 rounded-md border border-line p-3">
            <label className="flex items-start gap-3">
              <input type="checkbox" checked={!!v.sizeChart} onChange={(e) => set("sizeChart", e.target.checked ? { columns: ["Size", "Bust", "Waist", "Hip"], rows: [], note: "All measurements are in inches." } : null)} className="mt-0.5 h-4 w-4 accent-deep" />
              <span><span className="block text-sm font-medium text-deep">Use a size chart for this product</span><span className="text-xs text-muted">Otherwise the default chart (Website content → Size chart) is shown, if one is set.</span></span>
            </label>
            {v.sizeChart && <div className="mt-4"><SizeChartEditor value={v.sizeChart} onChange={(c) => set("sizeChart", c)} /></div>}
          </div>
          <label className="mt-5 flex items-start gap-3 rounded-md border border-line p-3">
            <input type="checkbox" checked={v.allowNote ?? true} onChange={(e) => set("allowNote", e.target.checked)} className="mt-0.5 h-4 w-4 accent-deep" />
            <span><span className="block text-sm font-medium text-deep">Show customisation box</span><span className="text-xs text-muted">Free-text box where customers describe changes (neckline, sleeves, fit…).</span></span>
          </label>
          <label className="mt-3 flex items-start gap-3 rounded-md border border-line p-3">
            <input type="checkbox" checked={v.allowCustomMeasurements} onChange={(e) => set("allowCustomMeasurements", e.target.checked)} className="mt-0.5 h-4 w-4 accent-deep" />
            <span><span className="block text-sm font-medium text-deep">Allow custom measurements</span><span className="text-xs text-muted">Adds a “Custom (my measurements)” size with a measurement form.</span></span>
          </label>

          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between"><p className="label mb-0">Customisation options</p>
              <div className="flex flex-wrap gap-2">
                {OPTION_PRESETS.map((p) => (
                  <button type="button" key={p.label} disabled={p.groups().some((g) => v.customOptions.some((x) => x.name === g.name))}
                    onClick={() => set("customOptions", [...v.customOptions, ...p.groups()])} className={btnSecondary}><Plus size={14} /> {p.label}</button>
                ))}
                <button type="button" onClick={() => set("customOptions", [...v.customOptions, { name: "", required: false, choices: [{ label: "", priceDelta: 0 }] }])} className={btnSecondary}><Plus size={14} /> Add option</button>
              </div>
            </div>
            {v.customOptions.length === 0 && <p className="text-sm text-muted">e.g. Blouse (Unstitched / Stitch blouse), Padding, Wrap on saree, Sleeve length — each choice can add to the price. Use “Show only when” to open extra options after a choice is clicked.</p>}
            <div className="space-y-4">
              {v.customOptions.map((g, i) => (
                <div key={i} className="rounded-md border border-line bg-ivory/30 p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <input value={g.name} onChange={(e) => renameGroup(i, e.target.value)} placeholder="Option name (e.g. Sleeve length)" className={cn(inputCls, "flex-1")} />
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={g.required} onChange={(e) => setGroup(i, { required: e.target.checked })} className="accent-deep" /> Required</label>
                    <button type="button" onClick={() => set("customOptions", v.customOptions.filter((_, j) => j !== i))} className="p-2 text-danger" aria-label="Remove option"><Trash2 size={16} /></button>
                  </div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    <label className="block"><span className="text-[11px] text-muted">Display as</span>
                      <select value={g.type ?? "chips"} onChange={(e) => setGroup(i, { type: e.target.value as Group["type"] })} className={cn(inputCls, "py-1.5 text-sm")}>
                        <option value="chips">Buttons (pick one)</option><option value="checkboxes">Checkboxes (pick any)</option><option value="select">Dropdown</option><option value="text">Typed answer</option>
                      </select></label>
                    <label className="block sm:col-span-2"><span className="text-[11px] text-muted">Show only when (optional)</span>
                      <select value={(() => { if (!g.showIf) return ""; const j = v.customOptions.findIndex((o) => o.name === g.showIf!.group); const k = j < 0 ? -1 : v.customOptions[j].choices.findIndex((c) => c.label === g.showIf!.choice); return j < 0 || k < 0 ? "" : `${j}:${k}`; })()}
                        onChange={(e) => { if (!e.target.value) return setGroup(i, { showIf: null }); const [j, k] = e.target.value.split(":").map(Number); setGroup(i, { showIf: { group: v.customOptions[j].name, choice: v.customOptions[j].choices[k].label } }); }}
                        className={cn(inputCls, "py-1.5 text-sm")}>
                        <option value="">Always show</option>
                        {v.customOptions.flatMap((o, j) => j === i || !o.name.trim() || o.type === "text" ? [] : o.choices.map((c, k) => c.label.trim() ? (
                          <option key={`${j}:${k}`} value={`${j}:${k}`}>{o.name} = {c.label}</option>
                        ) : null))}
                      </select></label>
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <input value={g.hint ?? ""} onChange={(e) => setGroup(i, { hint: e.target.value })} placeholder="Helper text (optional), e.g. Adds about 15 days" className={cn(inputCls, "text-xs")} />
                    {(g.type === "select" || g.type === "text") && <input value={g.placeholder ?? ""} onChange={(e) => setGroup(i, { placeholder: e.target.value })} placeholder="Placeholder, e.g. Select waist" className={cn(inputCls, "text-xs")} />}
                  </div>
                  {g.type === "text" ? <p className="mt-3 text-xs text-muted">Customers type their answer (no price change).</p> : (
                  <div className="mt-3 space-y-2">
                    {g.choices.map((c, ci) => (
                      <div key={ci} className="flex items-center gap-2">
                        <input value={c.label} onChange={(e) => renameChoice(i, ci, e.target.value)} placeholder="Choice" className={cn(inputCls, "flex-1")} />
                        <div className="relative w-36"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">+₹</span>
                          <input type="number" min={0} value={c.priceDelta} onChange={(e) => setGroup(i, { choices: g.choices.map((x, k) => (k === ci ? { ...x, priceDelta: e.target.value } : x)) })} className={cn(inputCls, "pl-9")} /></div>
                        <button type="button" onClick={() => setGroup(i, { choices: g.choices.filter((_, k) => k !== ci) })} className="p-2 text-muted hover:text-danger" aria-label="Remove choice"><X size={15} /></button>
                      </div>
                    ))}
                    <button type="button" onClick={() => setGroup(i, { choices: [...g.choices, { label: "", priceDelta: 0 }] })} className="text-xs font-medium text-aqua-teal hover:underline">+ Add choice</button>
                    {g.type === "select" && g.choices.every((c) => !c.label.trim()) && <p className="text-xs text-amber-700">No values yet — customers will see a text box until you add choices.</p>}
                  </div>)}
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card title="Search engine listing">
          <div className="space-y-4">
            {field(`SEO title (${(v.seoTitle ?? "").length}/70)`, <input maxLength={70} value={v.seoTitle ?? ""} onChange={(e) => set("seoTitle", e.target.value)} placeholder={v.name} className={inputCls} />)}
            {field(`Meta description (${(v.seoDescription ?? "").length}/170)`, <textarea rows={2} maxLength={170} value={v.seoDescription ?? ""} onChange={(e) => set("seoDescription", e.target.value)} placeholder={v.shortDescription ?? ""} className={inputCls} />)}
            <div className="rounded-md bg-ivory/50 p-4">
              <p className="truncate text-lg text-[#1a0dab]">{v.seoTitle || v.name || "Product title"} | Stay Tuned Boutique</p>
              <p className="text-xs text-[#006621]">…/product/{v.slug || "product-url"}</p>
              <p className="mt-1 line-clamp-2 text-sm text-muted">{v.seoDescription || v.shortDescription || "Add a description to improve how this product appears in Google."}</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="space-y-6 xl:sticky xl:top-6 xl:self-start">
        <Card title="Publish">
          <div className="space-y-4">
            {field("Status", <select value={v.status} onChange={(e) => set("status", e.target.value as ProductFormValue["status"])} className={inputCls}>
              <option value="active">Active — visible on site</option><option value="draft">Draft — hidden</option><option value="archived">Archived</option></select>)}
            {field("Category", <select value={v.categoryId ?? ""} onChange={(e) => set("categoryId", e.target.value || null)} className={inputCls}>
              <option value="">No category</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>)}
            <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={v.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} className="h-4 w-4 accent-deep" /> Featured on homepage</label>
            <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={v.isNewArrival} onChange={(e) => set("isNewArrival", e.target.checked)} className="h-4 w-4 accent-deep" /> Show in Latest arrivals</label>
          </div>
          {state.error && <p role="alert" className="mt-4 rounded-md bg-danger/10 p-3 text-sm text-danger">{state.error}</p>}
          <div className="mt-5 flex gap-2">
            <button disabled={pending} className={cn(btnPrimary, "flex-1")}>{pending ? "Saving…" : v.id ? "Save changes" : "Create product"}</button>
            <Link href="/admin/products" className={btnSecondary}>Cancel</Link>
          </div>
          {v.id && v.status === "active" && <a href={`/product/${v.slug}`} target="_blank" className="mt-3 block text-center text-xs text-aqua-teal hover:underline">View on website ↗</a>}
        </Card>
      </div>
    </form>
  );
}
