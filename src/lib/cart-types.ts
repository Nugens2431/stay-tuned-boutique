import { z } from "zod";

export const measurementsSchema = z.object({
  bust: z.string().max(20).optional(), waist: z.string().max(20).optional(), hip: z.string().max(20).optional(), height: z.string().max(20).optional(),
  shoulder: z.string().max(20).optional(), armhole: z.string().max(20).optional(), sleeveLength: z.string().max(20).optional(),
  topLength: z.string().max(20).optional(), bottomLength: z.string().max(20).optional(), neckFront: z.string().max(20).optional(),
  neckBack: z.string().max(20).optional(), notes: z.string().max(500).optional(),
}).partial();

export const cartLineSchema = z.object({
  productId: z.string().uuid(),
  size: z.string().max(40).optional(),
  options: z.record(z.string().max(60), z.string().max(300)).default({}),
  measurements: measurementsSchema.optional(),
  note: z.string().trim().max(500).optional(),
  quantity: z.number().int().min(1).max(20),
});

export type CartLine = z.infer<typeof cartLineSchema>;

/** Client-side cart line (adds display data; never trusted by the server). */
export type ClientCartLine = CartLine & {
  key: string; name: string; slug: string; image?: string; unitPrice: number;
};

export const CUSTOM_SIZE = "Custom (my measurements)";
