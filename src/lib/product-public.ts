import type { CustomOptionGroup, SizeChartTable } from "@/db/schema";
import type { ConfiguratorProduct } from "@/components/site/ProductConfigurator";

type Row = {
  id: string; name: string; slug: string; price: number; sizes: string[]; soldOutSizes: string[]; isSoldOut: boolean;
  madeToOrder: boolean; leadTimeDays: number | null; customOptions: CustomOptionGroup[]; allowCustomMeasurements: boolean; allowNote: boolean;
  sizeChart?: SizeChartTable | null; images: { url: string }[];
};

/** Strips a product row down to what the browser may see (never stock counts). */
export function toPublicProduct(p: Row): ConfiguratorProduct {
  return {
    id: p.id, name: p.name, slug: p.slug, price: p.price, image: p.images[0]?.url, sizes: p.sizes, soldOutSizes: p.soldOutSizes,
    isSoldOut: p.isSoldOut, madeToOrder: p.madeToOrder, leadTimeDays: p.leadTimeDays, customOptions: p.customOptions,
    allowCustomMeasurements: p.allowCustomMeasurements, allowNote: p.allowNote,
  };
}
