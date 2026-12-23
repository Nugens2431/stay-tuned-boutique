"use client";
import { Check } from "lucide-react";
import type { CustomOptionGroup } from "@/db/schema";
import { chosenLabels, isFreeText, isMulti, isOptionVisible, MULTI_SEP, optionDelta, pruneHidden } from "@/lib/options";
import { cn } from "@/lib/utils";
import { useMoney } from "@/components/site/Currency";

/** Renders a product's option groups. Child groups (showIf) slide in under the choice that reveals them. */
export function OptionGroups({ groups, value, onChange, missing }: {
  groups: CustomOptionGroup[]; value: Record<string, string>; onChange: (v: Record<string, string>) => void; missing?: string;
}) {
  const set = (name: string, v: string | undefined) => {
    const n = { ...value };
    if (v === undefined || v === "") delete n[name]; else n[name] = v;
    onChange(pruneHidden(groups, n));
  };
  const { fmt } = useMoney();
  const price = (d: number, on: boolean) => d > 0 && <span className={on ? "text-gold" : "text-muted"}> +{fmt(d)}</span>;

  return (
    <div className="space-y-6">
      {groups.filter((g) => isOptionVisible(g, value, groups)).map((g) => {
        const id = `opt-${g.name.replace(/\W+/g, "-").toLowerCase()}`;
        const child = !!g.showIf;
        const err = missing === g.name;
        const label = <>{g.name}{g.required && <span className="text-danger"> *</span>}</>;
        let control: React.ReactNode;

        if (isMulti(g)) {
          const picked = chosenLabels(g, value[g.name]);
          const toggle = (l: string) => {
            const next = picked.includes(l) ? picked.filter((x) => x !== l) : [...picked, l];
            set(g.name, g.choices.map((c) => c.label).filter((c) => next.includes(c)).join(MULTI_SEP)); // keep admin order
          };
          control = (
            <div className="space-y-2">
              {g.choices.map((c) => {
                const on = picked.includes(c.label);
                return (
                  <label key={c.label} className={cn("flex min-h-12 cursor-pointer items-center gap-3 border px-4 py-3 text-sm transition",
                    on ? "border-deep bg-ivory" : "border-line bg-white hover:border-deep", err && !on && "border-danger")}>
                    <input type="checkbox" className="peer sr-only" checked={on} onChange={() => toggle(c.label)} />
                    <span aria-hidden className={cn("grid h-5 w-5 shrink-0 place-items-center border transition peer-focus-visible:ring-2 peer-focus-visible:ring-aqua-teal",
                      on ? "border-deep bg-deep text-ivory" : "border-muted/70 bg-white")}>{on && <Check size={13} strokeWidth={3} />}</span>
                    <span className="text-deep">{c.label}{price(c.priceDelta, on)}</span>
                  </label>
                );
              })}
            </div>
          );
        } else if (isFreeText(g)) {
          control = (
            <input id={id} value={value[g.name] ?? ""} maxLength={80} onChange={(e) => set(g.name, e.target.value)}
              placeholder={g.placeholder || `Enter ${g.name.toLowerCase()}`} className={cn("field py-2.5", err && "border-danger")} />
          );
        } else if (g.type === "select") {
          control = (
            <select id={id} value={value[g.name] ?? ""} onChange={(e) => set(g.name, e.target.value || undefined)} className={cn("field py-3", err && "border-danger")}>
              {!(g.required && !g.showIf) && <option value="">{g.placeholder || `Select ${g.name.toLowerCase()}`}</option>}
              {g.choices.map((c) => <option key={c.label} value={c.label}>{c.label}{c.priceDelta > 0 ? ` (+${fmt(c.priceDelta)})` : ""}</option>)}
            </select>
          );
        } else {
          control = (
            <div className="flex flex-wrap gap-2" role={g.choices.length > 1 ? "radiogroup" : "group"} aria-labelledby={`${id}-l`}>
              {g.choices.map((c) => {
                const on = value[g.name] === c.label;
                const single = g.choices.length === 1; // one-choice groups behave like a checkbox
                return (
                  <button key={c.label} type="button" aria-pressed={on}
                    onClick={() => set(g.name, on && (!g.required || single) ? undefined : c.label)}
                    className={cn("inline-flex min-h-11 items-center gap-2 border px-3.5 py-2.5 text-left text-xs transition",
                      on ? "border-deep bg-deep text-ivory" : "border-line bg-white text-deep hover:border-deep", err && !on && "border-danger")}>
                    {single && <span className={cn("grid h-3.5 w-3.5 shrink-0 place-items-center border", on ? "border-gold bg-gold text-rich" : "border-muted")}>{on && "✓"}</span>}
                    <span>{c.label}{price(c.priceDelta, on)}</span>
                  </button>
                );
              })}
            </div>
          );
        }

        return (
          <fieldset key={g.name} className={cn(child && "animate-fade-up border-l-2 border-gold/70 bg-ivory/50 py-3 pl-4 pr-3")}>
            {isFreeText(g) || g.type === "select"
              ? <label htmlFor={id} id={`${id}-l`} className="label">{label}</label>
              : <legend id={`${id}-l`} className="label">{label}</legend>}
            <div className="mt-1">{control}</div>
            {g.hint && <p className="mt-2 text-xs leading-5 text-muted">{g.hint}</p>}
          </fieldset>
        );
      })}
    </div>
  );
}

export function optionsUnitPrice(base: number, groups: CustomOptionGroup[], value: Record<string, string>) {
  return groups.reduce((s, g) => (isOptionVisible(g, value, groups) ? s + optionDelta(g, value[g.name]) : s), base);
}

/** Returns the first visible required group without a value. */
export function firstMissing(groups: CustomOptionGroup[], value: Record<string, string>) {
  return groups.find((g) => g.required && isOptionVisible(g, value, groups) && !value[g.name]?.trim());
}

/** True when the product can go straight into the bag without the customer choosing anything. */
export function needsChoices(p: { sizes: string[]; customOptions: CustomOptionGroup[] }) {
  return p.sizes.length > 0 || p.customOptions.some((g) => g.required && !g.showIf && !(g.type === "select" && g.choices.length));
}
