import "server-only";
import { inArray, and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { CartLine } from "./cart-types";
import { CUSTOM_SIZE } from "./cart-types";
import { getSettings } from "./settings";
import { toPaise } from "./utils";
import { chosenLabels, isFreeText, isMulti, isOptionVisible, MULTI_SEP, pruneHidden } from "./options";

export type PricedLine = CartLine & { name: string; imageUrl: string | null; unitPrice: number; lineTotal: number };
export type PricedCart = { lines: PricedLine[]; subtotal: number; shipping: number; discount: number; total: number };

export class CartError extends Error {}

/** Re-prices a cart entirely from the database. Client prices are never trusted. */
export async function priceCart(lines: CartLine[]): Promise<PricedCart> {
  if (!lines.length) throw new CartError("Your bag is empty.");
  const ids = [...new Set(lines.map((l) => l.productId))];
  const rows = await db.query.products.findMany({
    where: and(inArray(schema.products.id, ids), eq(schema.products.status, "active")),
    with: { images: { orderBy: (i, { asc }) => [asc(i.sortOrder)], limit: 1 } },
  });
  const byId = new Map(rows.map((p) => [p.id, p]));

  const priced: PricedLine[] = lines.map((line) => {
    const p = byId.get(line.productId);
    if (!p) throw new CartError("An item in your bag is no longer available.");
    const isCustom = line.size === CUSTOM_SIZE;
    if (isCustom && !p.allowCustomMeasurements) throw new CartError(`${p.name} is not available in custom sizes.`);
    if (p.sizes.length && !line.size) throw new CartError(`Please choose a size for ${p.name}.`);
    if (line.size && !isCustom && p.sizes.length && !p.sizes.includes(line.size)) throw new CartError(`Size ${line.size} is not available for ${p.name}.`);
    if (p.isSoldOut) throw new CartError(`${p.name} is sold out.`);
    if (line.size && p.soldOutSizes.includes(line.size)) throw new CartError(`Size ${line.size} of ${p.name} is sold out.`);
    if (isCustom && !line.measurements?.bust) throw new CartError(`Please add your measurements for ${p.name}.`);

    let unit = p.price;
    const options = pruneHidden(p.customOptions, line.options); // ignore unknown or hidden groups
    for (const group of p.customOptions) {
      if (!isOptionVisible(group, options, p.customOptions)) continue;
      const chosen = options[group.name]?.trim();
      if (!chosen) { if (group.required) throw new CartError(`Please ${isFreeText(group) ? "enter" : "choose"} ${group.name.toLowerCase()} for ${p.name}.`); continue; }
      if (isFreeText(group)) { options[group.name] = chosen.slice(0, 80); continue; }
      const labels = [...new Set(chosenLabels(group, chosen))];
      if (!isMulti(group) && labels.length > 1) throw new CartError(`Invalid option for ${p.name}.`);
      for (const l of labels) {
        const choice = group.choices.find((c) => c.label === l);
        if (!choice) throw new CartError(`Invalid option for ${p.name}.`);
        unit += choice.priceDelta;
      }
      options[group.name] = labels.join(MULTI_SEP);
    }
    if (!p.allowNote) line = { ...line, note: undefined };

    return {
      ...line, options, measurements: isCustom ? line.measurements : undefined,
      name: p.name, imageUrl: p.images[0]?.url ?? null, unitPrice: unit, lineTotal: unit * line.quantity,
    };
  });

  // Availability is controlled manually by the admin (Sold out flags). Stock numbers stay internal.

  const settings = await getSettings();
  const subtotal = priced.reduce((s, l) => s + l.lineTotal, 0);
  const shipping = subtotal >= toPaise(settings.shipping.freeAbove) ? 0 : toPaise(settings.shipping.flatRate);
  return { lines: priced, subtotal, shipping, discount: 0, total: subtotal + shipping };
}
